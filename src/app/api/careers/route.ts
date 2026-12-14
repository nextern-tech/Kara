import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { applicationHistory, applications } from "@/db/schema";
import { applicationSchema } from "@/lib/validation";
import { apiFailure, json, limit, preflight, readJson } from "@/lib/security";
import { sendMail } from "@/lib/mail";
import { sendTeamNotification } from "@/lib/notify";
import { jobTitle } from "@/lib/content";
import { recordAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function POST(req: Request) {
  try {
    await preflight(req, "career-ip", 8, 60);
    const input = applicationSchema.parse(await readJson(req));
    if (input.website) {
      return json({ reference: `OXJ-${randomBytes(6).toString("hex").toUpperCase()}`, receipt: "disabled" }, 201);
    }

    await limit("career-email", input.email, 4, 60 * 24);
    const reference = `OXJ-${randomBytes(6).toString("hex").toUpperCase()}`;

    const row = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(applications)
        .values({
          reference,
          jobId: input.jobId,
          name: input.name,
          email: input.email,
          link: input.link,
          message: input.message,
        })
        .returning({ id: applications.id });

      await tx.insert(applicationHistory).values({
        applicationId: created.id,
        fromStatus: null,
        status: "received",
        note: "ثبت اولیه درخواست همکاری",
      });

      await recordAudit(
        {
          actorEmail: input.email,
          action: "application.created",
          targetType: "application",
          targetId: created.id,
          metadata: { reference, jobId: input.jobId },
          req,
        },
        tx,
      );
      return created;
    });

    const receipt = await sendMail(
      input.email,
      `اونیکس | دریافت درخواست همکاری ${reference}`,
      `${input.name} عزیز،\n\nدرخواست شما برای موقعیت «${jobTitle(input.jobId)}» ثبت شد.\nکد پیگیری: ${reference}\n\nمی‌توانید از بخش «پیگیری درخواست» با همین کد و ایمیل وضعیت بررسی را مشاهده کنید.\n\nگروه مهندسی و فناوری اونیکس`,
      `application-${row.id}`,
    );

    await db
      .update(applications)
      .set({ mailStatus: receipt })
      .where(eq(applications.id, row.id))
      .catch(() => logger.warn("application.mail_status_update_failed", { applicationId: row.id }));

    await sendTeamNotification(
      `درخواست همکاری تازه ${reference}`,
      `درخواست همکاری تازه‌ای ثبت شد.\n\nکد پیگیری: ${reference}\nموقعیت: ${jobTitle(input.jobId)}\nنام: ${input.name}\nایمیل: ${input.email}${
        input.link ? `\nپیوند: ${input.link}` : ""
      }\n\n${input.message.slice(0, 600)}`,
      `team-application-${row.id}`,
    );

    return json({ reference, receipt }, 201);
  } catch (error) {
    return apiFailure(error);
  }
}
