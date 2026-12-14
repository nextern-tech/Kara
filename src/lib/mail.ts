import { Resend } from "resend";
import { escapeHtml } from "./format";
import { logger } from "./logger";
import { siteConfig } from "./site";

export type MailResult = "sent" | "disabled" | "failed";

let client: Resend | null = null;
function getClient(): Resend {
  if (!client) client = new Resend(process.env.RESEND_API_KEY);
  return client;
}

export const emailEnabled = () =>
  Boolean(process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM_EMAIL?.trim());

const stripCrlf = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

function renderHtml(subject: string, text: string): string {
  const safeTitle = escapeHtml(subject);
  const paragraphs = text
    .split(/\n{2,}/)
    .map(
      (block) =>
        `<p style="margin:0 0 14px;line-height:1.9;color:#202b39;">${escapeHtml(block).replace(/\n/g, "<br/>")}</p>`,
    )
    .join("");
  return `<!doctype html>
<html lang="fa" dir="rtl">
<body style="margin:0;padding:24px;background:#f5f7fa;font-family:Tahoma,Arial,sans-serif;direction:rtl;text-align:right;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #dfe4eb;border-radius:8px;padding:28px;">
    <div style="font-size:12px;color:#2957dd;font-weight:700;margin-bottom:10px;">${escapeHtml(siteConfig.legalName)}</div>
    <h1 style="font-size:18px;margin:0 0 18px;color:#172536;">${safeTitle}</h1>
    ${paragraphs}
    <hr style="border:0;border-top:1px solid #e6eaf0;margin:20px 0 12px;"/>
    <div style="font-size:11px;color:#7a8698;">این پیام به‌صورت خودکار از سامانه ${escapeHtml(siteConfig.name)} ارسال شده است.</div>
  </div>
</body>
</html>`;
}

const MAIL_TIMEOUT_MS = 8_000;

export async function sendMail(
  to: string,
  subject: string,
  text: string,
  idempotencyKey?: string,
): Promise<MailResult> {
  if (!emailEnabled()) return "disabled";
  const cleanTo = stripCrlf(to);
  const cleanSubject = stripCrlf(subject).slice(0, 200);
  const from = stripCrlf(process.env.RESEND_FROM_EMAIL!);
  try {
    const sendPromise = getClient().emails.send(
      { from, to: [cleanTo], subject: cleanSubject, text, html: renderHtml(cleanSubject, text) },
      idempotencyKey ? { idempotencyKey: stripCrlf(idempotencyKey).slice(0, 256) } : undefined,
    );
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("MAIL_TIMEOUT")), MAIL_TIMEOUT_MS),
    );
    const { error } = await Promise.race([sendPromise, timeoutPromise]);
    if (error) {
      logger.warn("mail.rejected", { name: error.name });
      return "failed";
    }
    return "sent";
  } catch (err) {
    logger.warn("mail.unavailable", { name: err instanceof Error ? err.name : "unknown" });
    return "failed";
  }
}
