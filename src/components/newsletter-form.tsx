"use client";
import { useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle } from "lucide-react";

// Lightweight pre-check only; /api/newsletter performs full Zod validation server-side.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const checkEmail = (raw: FormDataEntryValue | null) => {
  const value = String(raw ?? "")
    .trim()
    .toLowerCase();
  return value.length <= 254 && EMAIL.test(value)
    ? { success: true as const, data: value }
    : { success: false as const, error: "ایمیل را به‌درستی وارد کنید." };
};

export function NewsletterForm() {
  const [state, setState] = useState<{ busy: boolean; msg: string; ok: boolean }>({ busy: false, msg: "", ok: false });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.busy) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const v = checkEmail(fd.get("newsletter_email"));
    if (!v.success) {
      setState({ busy: false, msg: v.error, ok: false });
      return;
    }
    setState({ busy: true, msg: "", ok: false });
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: v.data, website: String(fd.get("nl_website") ?? "") }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      form.reset();
      setState({ busy: false, msg: d.message, ok: true });
    } catch (err) {
      setState({
        busy: false,
        msg: err instanceof TypeError ? "ارتباط برقرار نشد." : err instanceof Error ? err.message : "خطا",
        ok: false,
      });
    }
  }

  return (
    <form className="newsletter" onSubmit={submit} noValidate>
      <label htmlFor="nl-email">خبرنامه فنی اونیکس</label>
      <p>اطلاع از راهنماها و یادداشت‌های فنی تازه.</p>
      <input type="text" name="nl_website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
      <div className="newsletter-row">
        <input
          id="nl-email"
          name="newsletter_email"
          type="email"
          dir="ltr"
          placeholder="name@company.com"
          autoComplete="email"
          required
          maxLength={254}
        />
        <button className="button primary" disabled={state.busy} aria-label="عضویت در خبرنامه">
          {state.busy ? <LoaderCircle className="spin" size={15} /> : <ArrowLeft size={15} />}
        </button>
      </div>
      {state.msg && (
        <small role="status" className={state.ok ? "nl-ok" : "nl-err"}>
          {state.msg}
        </small>
      )}
    </form>
  );
}
