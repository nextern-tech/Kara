"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, CheckCheck, CheckCircle2, Copy, LoaderCircle, ScanLine, X } from "lucide-react";
import { useUI } from "@/lib/store";
import { faDate, serviceName, services } from "@/lib/catalog";
import { jobTitle } from "@/lib/content";
import {
  applicationStatusLabels,
  inquirySchema,
  statusLabels,
  trackingSchema,
  type ApplicationStatus,
  type WorkflowStatus,
} from "@/lib/validation";

export function InquiryDialog() {
  const { modal, service, open, close } = useUI();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (modal && dialog) {
      if (!dialog.open) dialog.showModal();
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        if (dialog.open) dialog.close();
        document.body.style.overflow = prev;
      };
    }
  }, [modal]);

  return (
    <dialog
      ref={ref}
      className="inquiry-dialog"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-labelledby="dialog-title"
    >
      <div className="dialog-content">
        <div className="dialog-top">
          <span className="mono" dir="ltr">
            <i className="tiny-square" />
            kara / CONNECT
          </span>
          <button type="button" onClick={close} className="icon-button small" aria-label="بستن پنجره">
            <X size={17} />
          </button>
        </div>
        <h2 id="dialog-title">{modal === "track" ? "پیگیری درخواست" : "یک همکاری تازه"}</h2>
        <p className="dialog-desc">
          {modal === "track"
            ? "با ایمیل و کد پیگیری (OX یا OXJ)، از آخرین وضعیت درخواست خود باخبر شوید."
            : "از ایده یا نیاز سازمان‌تان بگویید؛ مسیر را با هم بررسی و طراحی می‌کنیم."}
        </p>
        <div className="dialog-tabs">
          <button type="button" className={modal === "inquiry" ? "selected" : ""} onClick={() => open("inquiry")}>
            ثبت درخواست
          </button>
          <button type="button" className={modal === "track" ? "selected" : ""} onClick={() => open("track")}>
            پیگیری درخواست
          </button>
        </div>
        {modal === "inquiry" ? (
          <InquiryForm key={service} selected={service} />
        ) : modal === "track" ? (
          <TrackingForm />
        ) : null}
      </div>
    </dialog>
  );
}

export function InquiryForm({
  selected,
  initialMessage = "",
  defaultName = "",
  defaultEmail = "",
}: {
  selected: string;
  initialMessage?: string;
  defaultName?: string;
  defaultEmail?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ reference: string; receipt: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const { remember, open } = useUI();
  const router = useRouter();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const data = { ...Object.fromEntries(form), consent: form.get("consent") === "on" };
    const result = inquirySchema.safeParse(data);
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      remember(result.data.email, body.reference);
      setReceipt(body);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "ارتباط با سرور برقرار نشد. دوباره تلاش کنید."
          : err instanceof Error
            ? err.message
            : "ثبت درخواست انجام نشد.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (receipt)
    return (
      <div className="success-panel" role="status">
        <span className="success-icon">
          <CheckCheck size={30} />
        </span>
        <h3>درخواست شما ثبت شد</h3>
        <p>تیم اونیکس درخواست شما را بررسی می‌کند. کد زیر را برای پیگیری نگه دارید.</p>
        <span className="field-caption">کد پیگیری شما</span>
        <div className="reference-box">
          <code dir="ltr">{receipt.reference}</code>
          <button
            type="button"
            aria-label="کپی کد پیگیری"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(receipt.reference);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? <Check size={17} /> : <Copy size={17} />}
          </button>
        </div>
        {receipt.receipt === "sent" && <small>رسید ثبت درخواست به ایمیل شما ارسال شد.</small>}
        <button type="button" className="button primary full" onClick={() => open("track")}>
          مشاهده وضعیت درخواست
          <ArrowLeft size={16} />
        </button>
      </div>
    );

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
      <div className="form-grid">
        <label>
          نام و نام خانوادگی <b>*</b>
          <input
            name="name"
            defaultValue={defaultName}
            autoComplete="name"
            required
            minLength={2}
            maxLength={100}
            placeholder="نام شما"
          />
        </label>
        <label>
          ایمیل <b>*</b>
          <input
            name="email"
            defaultValue={defaultEmail}
            dir="ltr"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            placeholder="name@company.com"
          />
        </label>
      </div>
      <div className="form-grid">
        <label>
          حوزه همکاری <b>*</b>
          <select name="service" defaultValue={selected} required>
            <option value="" disabled>
              انتخاب کنید
            </option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          نام سازمان <span>(اختیاری)</span>
          <input name="company" autoComplete="organization" maxLength={160} placeholder="نام کسب‌وکار" />
        </label>
      </div>
      <label>
        درباره پروژه <b>*</b>
        <textarea
          name="message"
          rows={3}
          required
          defaultValue={initialMessage}
          minLength={15}
          maxLength={3000}
          placeholder="کمی از مسئله، هدف و محدودیت‌های پروژه‌تان بگویید…"
        />
      </label>
      <label className="consent">
        <input name="consent" type="checkbox" required />
        <span>
          با استفاده از این اطلاعات برای بررسی درخواست، مطابق{" "}
          <Link href="/privacy" target="_blank" rel="noopener noreferrer">
            حریم خصوصی
          </Link>{" "}
          موافقم.
        </span>
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button disabled={busy} className="button primary full" type="submit">
        {busy ? (
          <>
            <LoaderCircle className="spin" size={17} />
            در حال ثبت درخواست…
          </>
        ) : (
          <>
            ثبت درخواست مشاوره
            <ArrowLeft size={16} />
          </>
        )}
      </button>
    </form>
  );
}

type Tracked =
  | {
      kind: "inquiry";
      reference: string;
      status: WorkflowStatus;
      service: string;
      history: { status: WorkflowStatus; createdAt: string }[];
    }
  | {
      kind: "application";
      reference: string;
      status: ApplicationStatus;
      jobId: string;
      history: { status: ApplicationStatus; createdAt: string }[];
    };

export function TrackingForm() {
  const tracking = useUI((s) => s.tracking);
  const [record, setRecord] = useState<Tracked | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = trackingSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    setRecord(null);
    if (!data.success) {
      setError(data.error.issues[0].message);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/inquiries/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data.data),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setRecord(body);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "ارتباط با سرور برقرار نشد."
          : err instanceof Error
            ? err.message
            : "خطا در بررسی وضعیت",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {!record ? (
        <form className="form-stack" onSubmit={submit} noValidate>
          <label>
            ایمیل ثبت درخواست
            <input
              name="email"
              defaultValue={tracking.email}
              type="email"
              required
              dir="ltr"
              autoComplete="email"
              placeholder="name@company.com"
            />
          </label>
          <label>
            کد پیگیری
            <input
              name="reference"
              defaultValue={tracking.reference}
              required
              maxLength={19}
              dir="ltr"
              className="tracking-input"
              placeholder="OX-... / OXJ-..."
            />
          </label>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <button type="submit" className="button primary full" disabled={busy}>
            {busy ? <LoaderCircle size={16} className="spin" /> : <ScanLine size={16} />}بررسی وضعیت
          </button>
        </form>
      ) : (
        <div className="tracking-result" role="status">
          <div className="tracking-heading">
            <h3>{record.kind === "application" ? jobTitle(record.jobId) : serviceName(record.service)}</h3>
            <span className="status-tag">
              {record.kind === "application" ? applicationStatusLabels[record.status] : statusLabels[record.status]}
            </span>
          </div>
          <code dir="ltr">{record.reference}</code>
          <h4>تاریخچه مراحل</h4>
          <ol>
            {record.history.map((h, i) => (
              <li key={i}>
                <CheckCircle2 size={17} />
                <span>
                  {record.kind === "application"
                    ? applicationStatusLabels[h.status as ApplicationStatus]
                    : statusLabels[h.status as WorkflowStatus]}
                </span>
                <time>{faDate(h.createdAt)}</time>
              </li>
            ))}
          </ol>
          <button type="button" className="button secondary full" onClick={() => setRecord(null)}>
            پیگیری درخواست دیگر
          </button>
        </div>
      )}
    </div>
  );
}
