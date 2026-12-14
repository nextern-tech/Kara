import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { inquiries, inquiryHistory } from "@/db/schema";
import { inquirySchema } from "@/lib/validation";
import { apiFailure, json, limit, preflight, readJson } from "@/lib/security";
import { sendMail } from "@/lib/mail";
import { sendTeamNotification } from "@/lib/notify";
import { serviceName } from "@/lib/catalog";
import { recordAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function POST(req: Request) {
  try {
    await preflight(req, "inquiry-ip", 12, 60);
    const input = inquirySchema.parse(await readJson(req));
    // Honeypot triggered: return a synthetic success without persisting or emailing.
    if (input.website) {
      return json({ reference: `OX-${randomBytes(8).toString("hex").toUpperCase()}`, receipt: "disabled" }, 201);
    }

    await limit("inquiry-email", input.email, 6, 60);
    const session = await auth();
    const reference = `OX-${randomBytes(8).toString("hex").toUpperCase()}`;

    const item = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(inquiries)
        .values({
          reference,
          userId: session?.user?.id ?? null,
          name: input.name,
          email: input.email,
          company: input.company,
          service: input.service,
          message: input.message,
        })
        .returning({ id: inquiries.id });

      await tx.insert(inquiryHistory).values({
        inquiryId: row.id,
        fromStatus: null,
        status: "received",
        actorId: session?.user?.id ?? null,
        note: "ثبت اولیه درخواست",
      });

      await recordAudit(
        {
          actorId: session?.user?.id ?? null,
          actorEmail: session?.user?.email ?? input.email,
          action: "inquiry.created",
          targetType: "inquiry",
          targetId: row.id,
          metadata: { reference, service: input.service },
          req,
        },
        tx,
      );
      return row;
    });

    const receipt = await sendMail(
      input.email,
      `اونیکس | تأیید ثبت درخواست ${reference}`,
      `${input.name} عزیز،\n\nدرخواست شما در حوزه «${serviceName(input.service)}» ثبت شد.\nکد پیگیری: ${reference}\n\nبا ایمیل و کد بالا می‌توانید وضعیت درخواست را از بخش «پیگیری درخواست» سایت بررسی کنید.\n\nگروه مهندسی و فناوری اونیکس`,
      `receipt-${item.id}`,
    );

    await db
      .update(inquiries)
      .set({ mailStatus: receipt })
      .where(eq(inquiries.id, item.id))
      .catch(() => logger.warn("inquiry.mail_status_update_failed", { inquiryId: item.id }));

    await sendTeamNotification(
      `درخواست تازه ${reference}`,
      `درخواست مشاوره تازه‌ای ثبت شد.\n\nکد پیگیری: ${reference}\nحوزه: ${serviceName(input.service)}\nنام: ${input.name}\nایمیل: ${input.email}${
        input.company ? `\nسازمان: ${input.company}` : ""
      }\n\n${input.message.slice(0, 600)}`,
      `team-inquiry-${item.id}`,
    );

    return json({ reference, receipt }, 201);
  } catch (error) {
    return apiFailure(error);
  }
}
