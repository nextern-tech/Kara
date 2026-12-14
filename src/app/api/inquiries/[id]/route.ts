import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { inquiries, inquiryHistory, users } from "@/db/schema";
import { requireApiSession } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { ApiError, apiFailure, json, limit, readJson } from "@/lib/security";
import { canTransitionInquiry, inquiryUpdateSchema, statusLabels } from "@/lib/validation";
import { sendMail } from "@/lib/mail";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireApiSession();
    const id = z.uuid().parse((await params).id);
    const input = inquiryUpdateSchema.parse(await readJson(req));
    const isAdmin = session.user.role === "admin";

    await limit("inquiry-update", session.user.id, 60, 15);

    // Non-admins may ONLY cancel their own inquiry while it is still in "received".
    if (!isAdmin) {
      if (
        input.priority !== undefined ||
        input.assigneeId !== undefined ||
        input.status !== "cancelled" ||
        input.previous !== "received"
      ) {
        throw new ApiError(403, "دسترسی مدیریت لازم است.", "FORBIDDEN");
      }

      const cancelled = await db.transaction(async (tx) => {
        const [updated] = await tx
          .update(inquiries)
          .set({ status: "cancelled", updatedAt: new Date() })
          .where(and(eq(inquiries.id, id), eq(inquiries.userId, session.user.id), eq(inquiries.status, "received")))
          .returning({ id: inquiries.id, reference: inquiries.reference });
        if (!updated) {
          throw new ApiError(409, "لغو درخواست فقط برای درخواست‌های خودتان در مرحله «ثبت‌شده» ممکن است.", "CONFLICT");
        }
        await tx.insert(inquiryHistory).values({
          inquiryId: id,
          fromStatus: "received",
          status: "cancelled",
          actorId: session.user.id,
          note: input.note || "لغو توسط متقاضی",
        });
        await recordAudit(
          {
            actorId: session.user.id,
            actorEmail: session.user.email,
            action: "inquiry.status_changed",
            targetType: "inquiry",
            targetId: id,
            metadata: { reference: updated.reference, from: "received", to: "cancelled", byOwner: true },
            req,
          },
          tx,
        );
        return updated;
      });
      return json({ ok: true, status: "cancelled", reference: cancelled.reference });
    }

    // Admin update path: validate assignee (must be an active admin) and state transition.
    if (input.assigneeId) {
      const [assignee] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, input.assigneeId), eq(users.role, "admin"), eq(users.status, "active")))
        .limit(1);
      if (!assignee) throw new ApiError(422, "مسئول انتخاب‌شده باید یک مدیر فعال باشد.", "INVALID_ASSIGNEE");
    }

    if (input.status && input.previous) {
      if (!canTransitionInquiry(input.previous, input.status)) {
        throw new ApiError(
          422,
          `انتقال وضعیت از «${statusLabels[input.previous]}» به «${statusLabels[input.status]}» مجاز نیست.`,
          "INVALID_TRANSITION",
        );
      }
    }

    const result = await db.transaction(async (tx) => {
      const patch: Partial<typeof inquiries.$inferInsert> = { updatedAt: new Date() };
      if (input.status) patch.status = input.status;
      if (input.priority) patch.priority = input.priority;
      if (input.assigneeId !== undefined) patch.assigneeId = input.assigneeId;

      const where =
        input.status && input.previous
          ? and(eq(inquiries.id, id), eq(inquiries.status, input.previous))
          : eq(inquiries.id, id);

      const [updated] = await tx
        .update(inquiries)
        .set(patch)
        .where(where)
        .returning({ email: inquiries.email, reference: inquiries.reference, status: inquiries.status });

      if (!updated) {
        throw new ApiError(409, "این درخواست هم‌زمان تغییر کرده یا وجود ندارد. صفحه را تازه‌سازی کنید.", "CONFLICT");
      }

      let historyId = "";
      if (input.status && input.previous) {
        const [hist] = await tx
          .insert(inquiryHistory)
          .values({
            inquiryId: id,
            fromStatus: input.previous,
            status: input.status,
            actorId: session.user.id,
            note: input.note || "",
          })
          .returning({ id: inquiryHistory.id });
        historyId = hist.id;
        await recordAudit(
          {
            actorId: session.user.id,
            actorEmail: session.user.email,
            action: "inquiry.status_changed",
            targetType: "inquiry",
            targetId: id,
            metadata: { reference: updated.reference, from: input.previous, to: input.status, note: input.note || "" },
            req,
          },
          tx,
        );
      } else {
        await recordAudit(
          {
            actorId: session.user.id,
            actorEmail: session.user.email,
            action: "inquiry.updated",
            targetType: "inquiry",
            targetId: id,
            metadata: {
              reference: updated.reference,
              ...(input.priority ? { priority: input.priority } : {}),
              ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
            },
            req,
          },
          tx,
        );
      }
      return { ...updated, historyId };
    });

    if (input.status) {
      await sendMail(
        result.email,
        `اونیکس | به‌روزرسانی وضعیت درخواست ${result.reference}`,
        `وضعیت درخواست ${result.reference} به «${statusLabels[input.status]}» تغییر کرد.${input.note ? `\n\nتوضیح: ${input.note}` : ""}\n\nگروه مهندسی و فناوری اونیکس`,
        result.historyId ? `status-${result.historyId}` : `status-${id}-${input.status}`,
      );
    }

    return json({ ok: true, status: result.status });
  } catch (error) {
    return apiFailure(error);
  }
}
