import { eq } from "drizzle-orm";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { emailSchema } from "@/lib/validation";
import { verifyHmacToken } from "@/lib/security";
import { recordAudit } from "@/lib/audit";
import { escapeHtml } from "@/lib/format";

// Signed unsubscribe flow: GET only confirms (no side effect), POST performs the change.
// This prevents email scanners / link prefetchers from unsubscribing users automatically.

function verify(emailRaw: string | null | undefined, tokenRaw: string | null | undefined) {
  const parsedEmail = emailSchema.safeParse(emailRaw ?? "");
  const token = (tokenRaw ?? "").trim();
  const valid = parsedEmail.success && token.length > 10 && verifyHmacToken("unsubscribe", parsedEmail.data, token);
  return { valid, email: parsedEmail.success ? parsedEmail.data : "" };
}

function page(title: string, body: string, status = 200): Response {
  const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"/><meta name="robots" content="noindex"/><title>${escapeHtml(title)} | اونیکس</title></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f7fa;font-family:Tahoma,sans-serif;color:#202b39;text-align:center;padding:24px;"><main style="max-width:440px;background:#fff;border:1px solid #dfe4eb;border-radius:8px;padding:28px;">${body}</main></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export function GET(req: Request) {
  const url = new URL(req.url);
  const { valid, email } = verify(url.searchParams.get("email"), url.searchParams.get("token"));
  if (!valid) {
    return page(
      "پیوند نامعتبر",
      `<h1 style="font-size:20px;margin:0 0 10px;">پیوند لغو عضویت معتبر نیست</h1><p style="font-size:13px;color:#697382;line-height:1.9;margin:0 0 18px;">لطفاً از پیوند کامل موجود در آخرین ایمیل دریافتی استفاده کنید.</p><a href="/" style="display:inline-block;background:#2957dd;color:#fff;text-decoration:none;padding:9px 18px;border-radius:5px;font-size:13px;">بازگشت به سایت</a>`,
      400,
    );
  }

  return page(
    "لغو عضویت",
    `<h1 style="font-size:20px;margin:0 0 10px;">لغو عضویت در خبرنامه</h1><p style="font-size:13px;color:#697382;line-height:1.9;margin:0 0 18px;">آیا می‌خواهید ایمیل <span dir="ltr">${escapeHtml(email)}</span> از فهرست خبرنامه اونیکس خارج شود؟</p><form method="post"><input type="hidden" name="email" value="${escapeHtml(email)}"/><input type="hidden" name="token" value="${escapeHtml(url.searchParams.get("token") ?? "")}"/><button type="submit" style="background:#b42318;color:#fff;border:0;padding:9px 18px;border-radius:5px;font-size:13px;cursor:pointer;">بله، لغو عضویت</button></form>`,
  );
}

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return new Response("درخواست نامعتبر است.", { status: 400 });
  }

  const { valid, email } = verify(form.get("email")?.toString(), form.get("token")?.toString());

  if (valid) {
    await db
      .update(subscribers)
      .set({ status: "unsubscribed", unsubscribedAt: new Date() })
      .where(eq(subscribers.email, email));
    await recordAudit({
      actorEmail: email,
      action: "subscriber.unsubscribed",
      targetType: "subscriber",
      targetId: email,
      req,
    });
  }

  if (!valid) {
    return page(
      "پیوند نامعتبر",
      `<h1 style="font-size:20px;margin:0 0 10px;">پیوند لغو عضویت معتبر نیست</h1><p style="font-size:13px;color:#697382;line-height:1.9;margin:0 0 18px;">لطفاً از پیوند کامل موجود در آخرین ایمیل دریافتی استفاده کنید.</p><a href="/" style="display:inline-block;background:#2957dd;color:#fff;text-decoration:none;padding:9px 18px;border-radius:5px;font-size:13px;">بازگشت به سایت</a>`,
      400,
    );
  }

  return page(
    "عضویت لغو شد",
    `<h1 style="font-size:20px;margin:0 0 10px;">عضویت شما لغو شد</h1><p style="font-size:13px;color:#697382;line-height:1.9;margin:0 0 18px;">ایمیل شما از فهرست خبرنامه اونیکس خارج شد.</p><a href="/" style="display:inline-block;background:#2957dd;color:#fff;text-decoration:none;padding:9px 18px;border-radius:5px;font-size:13px;">بازگشت به سایت</a>`,
  );
}
