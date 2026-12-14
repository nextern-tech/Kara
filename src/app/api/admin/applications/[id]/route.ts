import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { applicationHistory, applications } from "@/db/schema";
import { requireApiAdmin } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { ApiError, apiFailure, json, limit, readJson } from "@/lib/security";
import { applicationStatusLabels, applicationUpdateSchema, canTransitionApplication } from "@/lib/validation";
import { sendMail } from "@/lib/mail";
import { jobTitle } from "@/lib/content";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireApiAdmin();
    const id = z.uuid().parse((await params).id);
    const { status, previous, note } = applicationUpdateSchema.parse(await readJson(req));
    await limit("admin-app-update", session.user.id, 60, 15);

    if (status === previous) throw new ApiError(422, "وضعیت جدید باید با وضعیت فعلی متفاوت باشد.", "SAME_STATUS");
    if (!canTransitionApplication(previous, status)) {
      throw new ApiError(
        422,
        `انتقال از «${applicationStatusLabels[previous]}» به «${applicationStatusLabels[status]}» مجاز نیست.`,
        "INVALID_TRANSITION",
      );
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(applications)
        .set({ status, updatedAt: new Date() })
        .where(and(eq(applications.id, id), eq(applications.status, previous)))
        .returning({
          id: applications.id,
          email: applications.email,
          name: applications.name,
          reference: applications.reference,
          jobId: applications.jobId,
        });

      if (!row) {
        throw new ApiError(409, "وضعیت این درخواست قبلاً تغییر کرده است. صفحه را تازه‌سازی کنید.", "CONFLICT");
      }

      await tx.insert(applicationHistory).values({
        applicationId: row.id,
        fromStatus: previous,
        status,
        actorId: session.user.id,
        note: note || "",
      });

      await recordAudit(
        {
          actorId: session.user.id,
          actorEmail: session.user.email,
          action: "application.status_changed",
          targetType: "application",
          targetId: row.id,
          metadata: { reference: row.reference, from: previous, to: status, note: note || "" },
          req,
        },
        tx,
      );
      return row;
    });

    if (status === "interview" || status === "accepted") {
      await sendMail(
        updated.email,
        `اونیکس | به‌روزرسانی درخواست همکاری ${updated.reference}`,
        `${updated.name} عزیز،\n\nوضعیت درخواست شما برای موقعیت «${jobTitle(updated.jobId)}» به «${applicationStatusLabels[status]}» تغییر کرد.\n\nگروه مهندسی و فناوری اونیکس`,
        `app-${updated.id}-${status}`,
      );
    }

    return json({ ok: true, status });
  } catch (error) {
    return apiFailure(error);
  }
}
