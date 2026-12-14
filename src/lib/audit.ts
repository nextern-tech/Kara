import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { clientIp, hashIp } from "./security";
import { logger } from "./logger";

export type AuditAction =
  | "auth.register"
  | "auth.login_failed"
  | "auth.login_locked"
  | "auth.password_changed"
  | "auth.password_reset"
  | "auth.sessions_revoked"
  | "account.profile_updated"
  | "account.deleted"
  | "user.role_changed"
  | "user.status_changed"
  | "inquiry.created"
  | "inquiry.status_changed"
  | "inquiry.updated"
  | "inquiry.note_added"
  | "application.created"
  | "application.status_changed"
  | "subscriber.deleted"
  | "subscriber.unsubscribed"
  | "data.exported";

export const auditActionLabels: Record<string, string> = {
  "auth.register": "ثبت‌نام کاربر",
  "auth.login_failed": "تلاش ناموفق ورود",
  "auth.login_locked": "قفل موقت حساب",
  "auth.password_changed": "تغییر گذرواژه",
  "auth.password_reset": "بازیابی گذرواژه",
  "auth.sessions_revoked": "خروج از همه دستگاه‌ها",
  "account.profile_updated": "ویرایش پروفایل",
  "account.deleted": "حذف حساب کاربری",
  "user.role_changed": "تغییر نقش کاربر",
  "user.status_changed": "تغییر وضعیت حساب",
  "inquiry.created": "ثبت درخواست مشاوره",
  "inquiry.status_changed": "تغییر وضعیت درخواست",
  "inquiry.updated": "ویرایش اولویت/مسئول درخواست",
  "inquiry.note_added": "ثبت پیام/یادداشت درخواست",
  "application.created": "ثبت درخواست استخدام",
  "application.status_changed": "تغییر وضعیت درخواست استخدام",
  "subscriber.deleted": "حذف مشترک خبرنامه",
  "subscriber.unsubscribed": "لغو عضویت خبرنامه",
  "data.exported": "دریافت خروجی CSV",
};

type AuditInput = {
  actorId?: string | null;
  actorEmail?: string | null;
  action: AuditAction;
  targetType: "user" | "inquiry" | "application" | "subscriber" | "export" | "auth";
  targetId?: string;
  metadata?: Record<string, unknown>;
  req?: Request;
};

type Executor = Pick<typeof db, "insert">;

export async function recordAudit(input: AuditInput, executor: Executor = db): Promise<void> {
  try {
    const ip = input.req ? clientIp(input.req) : null;
    await executor.insert(auditLogs).values({
      actorId: input.actorId ?? null,
      actorEmail: (input.actorEmail ?? "").slice(0, 254),
      action: input.action,
      targetType: input.targetType,
      targetId: (input.targetId ?? "").slice(0, 120),
      metadata: input.metadata ?? {},
      ipHash: ip ? hashIp(ip) : "",
    });
  } catch (err) {
    logger.warn("audit.write_failed", {
      action: input.action,
      name: err instanceof Error ? err.name : "unknown",
    });
  }
}
