import { randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { resetTokens, users } from "@/db/schema";
import { ApiError, apiFailure, digest, hashPassword, json, limit, preflight, readJson } from "@/lib/security";
import { emailSchema, passwordSchema } from "@/lib/validation";
import { emailEnabled, sendMail } from "@/lib/mail";
import { sendSecurityNotice } from "@/lib/notify";
import { recordAudit } from "@/lib/audit";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("request"), email: emailSchema }),
  z.object({
    action: z.literal("reset"),
    token: z.string().regex(/^[a-f0-9]{64}$/, "پیوند بازیابی معتبر نیست."),
    password: passwordSchema,
  }),
]);

export async function POST(req: Request) {
  try {
    await preflight(req, "password-reset-ip", 8, 60);
    const data = schema.parse(await readJson(req));

    if (data.action === "request") {
      await limit("password-reset-email", data.email, 4, 60);
      if (!emailEnabled() || !process.env.APP_ORIGIN?.trim()) {
        throw new ApiError(
          503,
          "بازیابی ایمیلی هنوز توسط مدیر سامانه فعال نشده است. لطفاً از طریق بخش تماس با پشتیبانی هماهنگ کنید.",
          "MAIL_DISABLED",
        );
      }
      const [user] = await db
        .select({ id: users.id, status: users.status })
        .from(users)
        .where(eq(users.email, data.email))
        .limit(1);

      if (user && user.status === "active") {
        const token = randomBytes(32).toString("hex");
        await db.transaction(async (tx) => {
          await tx.delete(resetTokens).where(eq(resetTokens.userId, user.id));
          await tx
            .insert(resetTokens)
            .values({ digest: digest(token), userId: user.id, expiresAt: new Date(Date.now() + 30 * 60_000) });
        });
        const link = new URL(`/account?reset=${token}`, process.env.APP_ORIGIN).href;
        await sendMail(
          data.email,
          "بازیابی گذرواژه اونیکس",
          `تا ۳۰ دقیقه می‌توانید از پیوند زیر برای تعیین گذرواژه تازه استفاده کنید:\n\n${link}\n\nاگر این درخواست از طرف شما نبوده است، این پیام را نادیده بگیرید.`,
        );
      }
      return json({ ok: true });
    }

    const updated = await db.transaction(async (tx) => {
      const [token] = await tx
        .delete(resetTokens)
        .where(and(eq(resetTokens.digest, digest(data.token)), gt(resetTokens.expiresAt, new Date())))
        .returning({ userId: resetTokens.userId });
      if (!token) throw new ApiError(400, "پیوند بازیابی معتبر نیست یا منقضی شده است.", "INVALID_TOKEN");

      const [user] = await tx
        .update(users)
        .set({
          passwordHash: await hashPassword(data.password),
          sessionVersion: sql`${users.sessionVersion} + 1`,
          failedLoginCount: 0,
          lockedUntil: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, token.userId))
        .returning({ id: users.id, email: users.email });

      if (user) {
        await recordAudit(
          {
            actorId: user.id,
            actorEmail: user.email,
            action: "auth.password_reset",
            targetType: "user",
            targetId: user.id,
            req,
          },
          tx,
        );
      }
      return user;
    });

    if (!updated) throw new ApiError(400, "حساب کاربری یافت نشد.", "NOT_FOUND");

    await sendSecurityNotice(
      updated.email,
      "گذرواژه حساب اونیکس شما بازیابی شد",
      `گذرواژه حساب شما با موفقیت بازیابی و تغییر کرد.\n\nزمان: ${new Intl.DateTimeFormat("fa-IR", { dateStyle: "full", timeStyle: "short" }).format(new Date())}\n\nاگر این تغییر را انجام نداده‌اید، فوراً از پیوند «فراموشی گذرواژه» استفاده کنید یا با پشتیبانی اونیکس تماس بگیرید.`,
    );

    return json({ ok: true });
  } catch (error) {
    return apiFailure(error);
  }
}
