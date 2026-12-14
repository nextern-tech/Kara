"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import {
  inquiryTransitions,
  priorities,
  priorityLabels,
  statusLabels,
  type Priority,
  type WorkflowStatus,
} from "@/lib/workflow";

type AdminOption = { id: string; name: string };

export function InquiryControls({
  id,
  status,
  priority,
  assigneeId,
  admins,
  isAdmin,
}: {
  id: string;
  status: WorkflowStatus;
  priority: Priority;
  assigneeId: string | null;
  admins: AdminOption[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const allowed = inquiryTransitions[status];
  const [nextStatus, setNextStatus] = useState<WorkflowStatus>(allowed[0] ?? status);
  const [note, setNote] = useState("");
  const [prio, setPrio] = useState<Priority>(priority);
  const [owner, setOwner] = useState<string>(assigneeId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function send(payload: Record<string, unknown>, okMsg: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setNote("");
      setConfirmCancel(false);
      setNotice(okMsg);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "عملیات انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  if (!isAdmin) {
    if (status !== "received") return null;
    return (
      <div className="wf-box">
        <h4>مدیریت درخواست</h4>
        {confirmCancel ? (
          <div className="form-stack">
            <p className="muted-copy">از لغو این درخواست مطمئن هستید؟</p>
            <div className="admin-confirm">
              <button
                type="button"
                className="button danger-btn"
                disabled={busy}
                onClick={() => void send({ status: "cancelled", previous: status }, "درخواست لغو شد.")}
              >
                {busy ? <LoaderCircle size={14} className="spin" /> : "تأیید لغو"}
              </button>
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setConfirmCancel(false)}
              >
                انصراف
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="button secondary full" onClick={() => setConfirmCancel(true)}>
            لغو درخواست
          </button>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="wf-box">
      <h4>مدیریت گردش کار</h4>
      {allowed.length > 0 ? (
        <div className="form-stack">
          <label>
            انتقال به وضعیت
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as WorkflowStatus)}
              disabled={busy}
            >
              {allowed.map((s) => (
                <option key={s} value={s}>
                  {statusLabels[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            توضیح مرحله <span>(اختیاری)</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder="مثال: جلسه شناخت برای دوشنبه تنظیم شد"
              disabled={busy}
            />
          </label>
          <button
            type="button"
            className="button primary full"
            disabled={busy}
            onClick={() => void send({ status: nextStatus, previous: status, note }, "وضعیت به‌روزرسانی شد.")}
          >
            {busy ? <LoaderCircle size={14} className="spin" /> : "ثبت تغییر وضعیت"}
          </button>
        </div>
      ) : (
        <p className="muted-copy">این درخواست در وضعیت نهایی قرار دارد.</p>
      )}

      <div className="wf-divider" />

      <div className="form-stack">
        <label>
          اولویت
          <select value={prio} onChange={(e) => setPrio(e.target.value as Priority)} disabled={busy}>
            {priorities.map((p) => (
              <option key={p} value={p}>
                {priorityLabels[p]}
              </option>
            ))}
          </select>
        </label>
        <label>
          مسئول پیگیری
          <select value={owner} onChange={(e) => setOwner(e.target.value)} disabled={busy}>
            <option value="">تخصیص‌نیافته</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="button secondary full"
          disabled={busy || (prio === priority && (owner || null) === assigneeId)}
          onClick={() => void send({ priority: prio, assigneeId: owner || null }, "مشخصات پیگیری ذخیره شد.")}
        >
          ذخیره اولویت و مسئول
        </button>
      </div>

      {error && (
        <p className="form-error mt-2" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="form-notice mt-2" role="status">
          {notice}
        </p>
      )}
    </div>
  );
}
