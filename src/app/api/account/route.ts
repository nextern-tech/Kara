import { and, count, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireApiSession } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { ApiError, apiFailure, hashPassword, json, limit, readJson, verifyPassword } from "@/lib/security";
import { sendSecurityNotice } from "@/lib/notify";
import { nameSchema, passwordSchema } from "@/lib/validation";

const patchSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("profile"), name: nameSchema }),
  z.object({
    action: z.literal("password"),
    current: z.string().min(1, "گذرواژه فعلی را وارد کنید.").max(128),
    next: passwordSchema,
  }),
  z.object({ action: z.literal("revoke_sessions") }),
]);

const deleteSchema = z.object({
  password: z.string().min(1, "برای حذف حساب، گذرواژه فعلی را وارد کنید.").max(128),
});

export async function PATCH(req: Request) {
  try {
    const session = await requireApiSession();
    const data = patchSchema.parse(await readJson(req));

    if (data.action === "profile") {
      await limit("profile-update", session.user.id, 20, 15);
      await db.update(users).set({ name: data.name, updatedAt: new Date() }).where(eq(users.id, session.user.id));
      await recordAudit({
        actorId: session.user.id,
        actorEmail: session.user.email,
        action: "account.profile_updated",
        targetType: "user",
        targetId: session.user.id,
        req,
      });
      return json({ ok: true });
    }

    if (data.action === "revoke_sessions") {
      await limit("revoke-sessions", session.user.id, 10, 15);
      await db
        .update(users)
        .set({ sessionVersion: sql`${users.sessionVersion} + 1`, updatedAt: new Date() })
        .where(eq(users.id, session.user.id));
      await recordAudit({
        actorId: session.user.id,
        actorEmail: session.user.email,
        action: "auth.sessions_revoked",
        targetType: "user",
        targetId: session.user.id,
        req,
      });
      return json({ ok: true, signedOut: true });
    }

    await limit("password-change", session.user.id, 6, 60);
    const [user] = await db
      .select({ hash: users.passwordHash })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1);
    if (!user || !(await verifyPassword(data.current, user.hash))) {
      throw new ApiError(400, "گذرواژه فعلی درست نیست.", "INVALID_PASSWORD");
    }
    if (data.current === data.next) {
      throw new ApiError(422, "گذرواژه جدید باید با گذرواژه فعلی متفاوت باشد.", "SAME_PASSWORD");
    }

    await db
      .update(users)
      .set({
        passwordHash: await hashPassword(data.next),
        sessionVersion: sql`${users.sessionVersion} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, session.user.id));

    await recordAudit({
      actorId: session.user.id,
      actorEmail: session.user.email,
      action: "auth.password_changed",
      targetType: "user",
      targetId: session.user.id,
      req,
    });

    if (session.user.email) {
      await sendSecurityNotice(
        session.user.email,
        "گذرواژه حساب اونیکس شما تغییر کرد",
        `گذرواژه حساب شما با موفقیت تغییر کرد و همه نشست‌های قبلی بسته شدند.\n\nزمان: ${new Intl.DateTimeFormat("fa-IR", { dateStyle: "full", timeStyle: "short" }).format(new Date())}\n\nاگر این تغییر را انجام نداده‌اید، از پیوند «فراموشی گذرواژه» برای بازیابی فوری استفاده کنید.`,
      );
    }

    return json({ ok: true, signedOut: true });
  } catch (error) {
    return apiFailure(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await requireApiSession();
    const { password } = deleteSchema.parse(await readJson(req));
    await limit("account-delete", session.user.id, 5, 60);

    await db.transaction(async (tx) => {
      const [user] = await tx
        .select({ id: users.id, email: users.email, role: users.role, status: users.status, hash: users.passwordHash })
        .from(users)
        .where(eq(users.id, session.user.id))
        .limit(1);
      if (!user || !(await verifyPassword(password, user.hash))) {
        throw new ApiError(400, "گذرواژه فعلی درست نیست.", "INVALID_PASSWORD");
      }
      if (user.role === "admin" && user.status === "active") {
        const [{ total }] = await tx
          .select({ total: count() })
          .from(users)
          .where(and(eq(users.role, "admin"), eq(users.status, "active")));
        if (total <= 1) {
          throw new ApiError(
            422,
            "امکان حذف آخرین حساب مدیر فعال وجود ندارد. ابتدا مدیر دیگری تعیین کنید.",
            "LAST_ADMIN",
          );
        }
      }
      await recordAudit(
        {
          actorId: user.id,
          actorEmail: user.email,
          action: "account.deleted",
          targetType: "user",
          targetId: user.id,
          req,
        },
        tx,
      );
      await tx.delete(users).where(eq(users.id, user.id));
    });

    return json({ ok: true, deleted: true });
  } catch (error) {
    return apiFailure(error);
  }
}
