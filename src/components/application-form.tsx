"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCheck, LoaderCircle } from "lucide-react";
import { applicationSchema } from "@/lib/validation";

export function ApplicationForm({ jobId }: { jobId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const parsed = applicationSchema.safeParse({
      ...Object.fromEntries(form),
      jobId,
      consent: form.get("consent") === "on",
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setReference(body.reference);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "ارتباط با سرور برقرار نشد."
          : err instanceof Error
            ? err.message
            : "ارسال انجام نشد.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (reference)
    return (
      <div className="success-panel" role="status">
        <span className="success-icon">
          <CheckCheck size={28} />
        </span>
        <h3>درخواست شما ثبت شد</h3>
        <p>کد پیگیری زیر را نگه دارید؛ با همین کد و ایمیل می‌توانید وضعیت بررسی را از صفحه پیگیری ببینید.</p>
        <div className="reference-box">
          <code dir="ltr">{reference}</code>
        </div>
        <Link href="/track" className="button secondary full">
          رفتن به پیگیری درخواست
          <ArrowLeft size={15} />
        </Link>
      </div>
    );

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
      <label>
        نام و نام خانوادگی <b>*</b>
        <input name="name" autoComplete="name" maxLength={100} required />
      </label>
      <label>
        ایمیل <b>*</b>
        <input name="email" type="email" dir="ltr" autoComplete="email" maxLength={254} required />
      </label>
      <label>
        پیوند رزومه یا نمونه‌کار <span>(اختیاری، فقط https)</span>
        <input name="link" type="url" dir="ltr" maxLength={300} placeholder="https://" />
      </label>
      <label>
        معرفی کوتاه <b>*</b>
        <textarea
          name="message"
          rows={4}
          maxLength={3000}
          required
          placeholder="از تجربه‌های مرتبط و انگیزه‌تان برای این موقعیت بگویید…"
        />
      </label>
      <label className="consent">
        <input name="consent" type="checkbox" required />
        <span>
          با پردازش اطلاعاتم برای فرایند استخدام مطابق{" "}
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
      <button type="submit" className="button primary full" disabled={busy}>
        {busy ? (
          <LoaderCircle className="spin" size={16} />
        ) : (
          <>
            ارسال درخواست
            <ArrowLeft size={16} />
          </>
        )}
      </button>
    </form>
  );
}
