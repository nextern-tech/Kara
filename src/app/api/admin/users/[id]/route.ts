import { and, count, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireApiAdmin } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { ApiError, apiFailure, json, limit, readJson } from "@/lib/security";

const schema = z
  .object({
    role: z.enum(["member", "admin"]).optional(),
    status: z.enum(["active", "suspended"]).optional(),
  })
  .refine((d) => d.role !== undefined || d.status !== undefined, {
    message: "تغییری مشخص نشده است.",
  });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireApiAdmin();
    const id = z.uuid().parse((await params).id);
    if (id === session.user.id) {
      throw new ApiError(422, "نقش یا وضعیت حساب خودتان را نمی‌توانید تغییر دهید.", "SELF_MODIFICATION");
    }
    const input = schema.parse(await readJson(req));
    await limit("admin-user-update", session.user.id, 40, 15);

    const updated = await db.transaction(async (tx) => {
      const [target] = await tx
        .select({ id: users.id, role: users.role, status: users.status })
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
      if (!target) throw new ApiError(404, "کاربر پیدا نشد.", "NOT_FOUND");

      const nextRole = input.role ?? target.role;
      const nextStatus = input.status ?? target.status;

      // Prevent removing the last active administrator.
      if (target.role === "admin" && target.status === "active" && (nextRole !== "admin" || nextStatus !== "active")) {
        const [{ total }] = await tx
          .select({ total: count() })
          .from(users)
          .where(and(eq(users.role, "admin"), eq(users.status, "active")));
        if (total <= 1) {
          throw new ApiError(422, "حداقل یک مدیر فعال باید در سامانه باقی بماند.", "LAST_ADMIN");
        }
      }

      const [row] = await tx
        .update(users)
        .set({
          role: nextRole,
          status: nextStatus,
          sessionVersion: sql`${users.sessionVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, id))
        .returning({ id: users.id, role: users.role, status: users.status });

      if (input.role && input.role !== target.role) {
        await recordAudit(
          {
            actorId: session.user.id,
            actorEmail: session.user.email,
            action: "user.role_changed",
            targetType: "user",
            targetId: id,
            metadata: { from: target.role, to: nextRole },
            req,
          },
          tx,
        );
      }
      if (input.status && input.status !== target.status) {
        await recordAudit(
          {
            actorId: session.user.id,
            actorEmail: session.user.email,
            action: "user.status_changed",
            targetType: "user",
            targetId: id,
            metadata: { from: target.status, to: nextStatus },
            req,
          },
          tx,
        );
      }
      return row;
    });

    return json({ ok: true, role: updated.role, status: updated.status });
  } catch (error) {
    return apiFailure(error);
  }
}
