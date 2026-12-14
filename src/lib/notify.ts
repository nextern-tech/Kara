import { emailSchema } from "./validation";
import { sendMail } from "./mail";
import { logger } from "./logger";
import { siteConfig } from "./site";

// Operator-configured inbox for internal alerts (comma-separated).
// Kept separate from customer-facing mail so it can be routed to a shared team address.
export function teamRecipients(): string[] {
  const raw = process.env.NOTIFY_EMAIL?.trim();
  if (!raw) return [];
  const unique = new Set<string>();
  for (const part of raw.split(",")) {
    const parsed = emailSchema.safeParse(part.trim());
    if (parsed.success) unique.add(parsed.data);
    if (unique.size >= 5) break;
  }
  return [...unique];
}

export function absoluteUrl(path: string): string {
  return siteConfig.origin ? new URL(path, siteConfig.origin).href : path;
}

export async function sendTeamNotification(subject: string, text: string, key: string): Promise<void> {
  const recipients = teamRecipients();
  if (!recipients.length) return;
  const footer = `\n\nمشاهده در میز مدیریت: ${absoluteUrl("/account")}`;
  await Promise.all(
    recipients.map(async (to) => {
      const result = await sendMail(to, subject, text + footer, `${key}-${to}`);
      if (result === "failed") logger.warn("notify.team_failed", { key });
    }),
  );
}

// Security-sensitive account notices go to the account owner, never to the team inbox.
export async function sendSecurityNotice(email: string, subject: string, text: string): Promise<void> {
  const result = await sendMail(email, subject, text, `security-${email}-${Date.now()}`);
  if (result === "failed") logger.warn("notify.security_failed");
}
