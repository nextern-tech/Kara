import { z } from "zod";
import { jobIds } from "./content";
import { applicationWorkflow, priorities, workflow } from "./workflow";

export {
  applicationStatusLabels,
  applicationTransitions,
  applicationWorkflow,
  canTransitionApplication,
  canTransitionInquiry,
  inquiryTransitions,
  mailStatusLabels,
  nextPrimaryInquiryStatus,
  primaryWorkflow,
  priorities,
  priorityLabels,
  statusLabels,
  workflow,
  type ApplicationStatus,
  type Priority,
  type WorkflowStatus,
} from "./workflow";

export const serviceKeys = ["infrastructure", "software", "intelligence", "consulting"] as const;

const COMMON_WEAK_PASSWORDS = new Set([
  "password123",
  "password1234",
  "1234567890",
  "123456789a",
  "qwerty1234",
  "qwertyuiop1",
  "admin12345",
  "welcome123",
  "letmein123",
  "kara123456",
]);

export const emailSchema = z.string().trim().toLowerCase().max(254).email("ایمیل را به‌درستی وارد کنید.");

export const nameSchema = z
  .string()
  .trim()
  .min(2, "نام باید حداقل ۲ نویسه باشد.")
  .max(100, "نام بیش از حد طولانی است.")
  .refine((v) => !/[\r\n\0]/.test(v), "نام حاوی نویسه نامعتبر است.");

export const passwordSchema = z
  .string()
  .min(10, "گذرواژه باید حداقل ۱۰ نویسه داشته باشد.")
  .max(128, "گذرواژه بیش از حد طولانی است.")
  .refine(
    (v) => /[A-Za-z\u0600-\u06FF]/.test(v) && /[\d\W_]/.test(v),
    "گذرواژه باید ترکیبی از حروف و عدد یا نماد باشد.",
  )
  .refine((v) => !/^(.)\1+$/.test(v), "گذرواژه نباید از تکرار یک نویسه ساخته شود.")
  .refine(
    (v) => !COMMON_WEAK_PASSWORDS.has(v.toLowerCase()),
    "این گذرواژه بسیار رایج است؛ گذرواژه قوی‌تری انتخاب کنید.",
  );

// Hidden honeypot field; legitimate users leave it empty.
export const honeypotSchema = z.string().max(0).optional().default("");

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  website: z.string().max(200).optional().default(""),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "گذرواژه را وارد کنید.").max(128),
});

export const inquirySchema = z.object({
  name: nameSchema,
  email: emailSchema,
  company: z.string().trim().max(160).default(""),
  service: z.enum(serviceKeys, { error: "یک حوزه همکاری انتخاب کنید." }),
  message: z
    .string()
    .trim()
    .min(15, "شرح پروژه باید حداقل ۱۵ نویسه باشد.")
    .max(3000, "شرح پروژه نباید بیشتر از ۳۰۰۰ نویسه باشد."),
  consent: z.literal(true, { error: "برای ثبت درخواست، تأیید سیاست حریم خصوصی لازم است." }),
  website: z.string().max(200).optional().default(""),
});

export const inquiryUpdateSchema = z
  .object({
    status: z.enum(workflow).optional(),
    previous: z.enum(workflow).optional(),
    note: z.string().trim().max(500, "توضیح تغییر وضعیت حداکثر ۵۰۰ نویسه است.").optional().default(""),
    priority: z.enum(priorities).optional(),
    assigneeId: z.uuid().nullable().optional(),
  })
  .refine((d) => d.status !== undefined || d.priority !== undefined || d.assigneeId !== undefined, {
    message: "حداقل یک فیلد برای به‌روزرسانی لازم است.",
  })
  .refine((d) => d.status === undefined || d.previous !== undefined, {
    message: "برای تغییر وضعیت، ارسال وضعیت قبلی الزامی است.",
  });

export const trackingSchema = z.object({
  email: emailSchema,
  reference: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^(OX-[A-F0-9]{16}|OXJ-[A-F0-9]{12})$/, "کد پیگیری معتبر نیست (قالب OX-... یا OXJ-...)."),
});

export const inquiryNoteSchema = z.object({
  body: z
    .string()
    .trim()
    .min(2, "متن پیام باید حداقل ۲ نویسه باشد.")
    .max(2000, "متن پیام نباید بیشتر از ۲۰۰۰ نویسه باشد."),
  internal: z.boolean().default(false),
});

function isSafeHttpsUrl(raw: string): boolean {
  if (raw === "") return true;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    if (u.username || u.password) return false;
    const host = u.hostname.toLowerCase();
    if (!host.includes(".") || host.startsWith(".") || host.endsWith(".") || host.includes("..")) return false;
    if (host === "localhost" || host.endsWith(".local") || host.endsWith(".localhost")) return false;
    // Reject raw IPv4/IPv6 literals to avoid internal network links.
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[")) return false;
    return true;
  } catch {
    return false;
  }
}

export const applicationSchema = z.object({
  jobId: z.enum(jobIds, { error: "موقعیت شغلی معتبر نیست." }),
  name: nameSchema,
  email: emailSchema,
  link: z
    .string()
    .trim()
    .max(300)
    .refine(isSafeHttpsUrl, "پیوند رزومه یا نمونه‌کار باید یک نشانی معتبر https عمومی باشد.")
    .default(""),
  message: z
    .string()
    .trim()
    .min(30, "معرفی کوتاه باید حداقل ۳۰ نویسه باشد.")
    .max(3000, "معرفی نباید بیشتر از ۳۰۰۰ نویسه باشد."),
  consent: z.literal(true, { error: "برای ارسال درخواست، تأیید سیاست حریم خصوصی لازم است." }),
  website: z.string().max(200).optional().default(""),
});

export const applicationUpdateSchema = z.object({
  status: z.enum(applicationWorkflow),
  previous: z.enum(applicationWorkflow),
  note: z.string().trim().max(500, "یادداشت حداکثر ۵۰۰ نویسه است.").optional().default(""),
});
