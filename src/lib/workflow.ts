// Explicit state machines for inquiries and job applications (single source of truth).

export const workflow = ["received", "reviewing", "contacted", "completed", "cancelled"] as const;
export const primaryWorkflow = ["received", "reviewing", "contacted", "completed"] as const;
export type WorkflowStatus = (typeof workflow)[number];

export const statusLabels: Record<WorkflowStatus, string> = {
  received: "ثبت‌شده",
  reviewing: "در حال بررسی",
  contacted: "تماس گرفته شد",
  completed: "تکمیل‌شده",
  cancelled: "لغوشده",
};

export const inquiryTransitions: Record<WorkflowStatus, readonly WorkflowStatus[]> = {
  received: ["reviewing", "cancelled"],
  reviewing: ["contacted", "cancelled"],
  contacted: ["completed", "reviewing", "cancelled"],
  completed: [],
  cancelled: ["reviewing"],
};

export const nextPrimaryInquiryStatus = (current: WorkflowStatus): WorkflowStatus | null => {
  const idx = primaryWorkflow.indexOf(current as (typeof primaryWorkflow)[number]);
  return idx >= 0 && idx < primaryWorkflow.length - 1 ? primaryWorkflow[idx + 1] : null;
};

export const canTransitionInquiry = (from: WorkflowStatus, to: WorkflowStatus) => inquiryTransitions[from].includes(to);

export const priorities = ["low", "normal", "high"] as const;
export type Priority = (typeof priorities)[number];
export const priorityLabels: Record<Priority, string> = {
  low: "عادی - کم",
  normal: "معمولی",
  high: "فوری",
};

export const applicationWorkflow = ["received", "reviewing", "interview", "accepted", "archived"] as const;
export type ApplicationStatus = (typeof applicationWorkflow)[number];

export const applicationStatusLabels: Record<ApplicationStatus, string> = {
  received: "دریافت‌شده",
  reviewing: "در حال بررسی",
  interview: "دعوت به مصاحبه",
  accepted: "پذیرفته‌شده",
  archived: "بایگانی",
};

export const applicationTransitions: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  received: ["reviewing", "archived"],
  reviewing: ["interview", "archived"],
  interview: ["accepted", "reviewing", "archived"],
  accepted: ["archived"],
  archived: ["reviewing"],
};

export const canTransitionApplication = (from: ApplicationStatus, to: ApplicationStatus) =>
  applicationTransitions[from].includes(to);

export const mailStatusLabels: Record<string, string> = {
  sent: "ایمیل ارسال شد",
  disabled: "ایمیل غیرفعال",
  failed: "خطا در ارسال ایمیل",
  pending: "در صف ارسال",
};
