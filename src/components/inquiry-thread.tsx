"use client";
import { useState, type FormEvent } from "react";
import { LoaderCircle, Lock, MessageSquarePlus, Send } from "lucide-react";
import { faDateTime, faNumber } from "@/lib/format";
import { inquiryNoteSchema } from "@/lib/validation";

export type NoteItem = {
  id: string;
  authorName: string;
  authorRole: "member" | "admin";
  body: string;
  internal: boolean;
  createdAt: string;
};

export function InquiryThread({
  inquiryId,
  admin,
  closed = false,
  initialNotes,
}: {
  inquiryId: string;
  admin: boolean;
  closed?: boolean;
  initialNotes: NoteItem[];
}) {
  const [notes, setNotes] = useState<NoteItem[]>(initialNotes);
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const parsed = inquiryNoteSchema.safeParse({ body, internal: admin ? internal : false });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/inquiries/${inquiryId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setNotes((prev) => [...prev, data.note]);
      setBody("");
      setInternal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ارسال پیام انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="form-card thread-card" aria-labelledby="thread-heading">
      <div className="thread-head">
        <h2 id="thread-heading">
          <MessageSquarePlus size={18} />
          گفت‌وگو و یادداشت‌ها
        </h2>
        <span className="thread-count">{faNumber(notes.length)} پیام</span>
      </div>

      {notes.length ? (
        <ol className="thread-list">
          {notes.map((n) => (
            <li
              key={n.id}
              className={`thread-item ${n.authorRole === "admin" ? "is-team" : "is-member"} ${n.internal ? "is-internal" : ""}`}
            >
              <div className="thread-meta">
                <strong>{n.authorName}</strong>
                <span className="status-tag">{n.authorRole === "admin" ? "تیم اونیکس" : "متقاضی"}</span>
                {n.internal && (
                  <span className="internal-tag">
                    <Lock size={11} />
                    یادداشت داخلی
                  </span>
                )}
                <time>{faDateTime(n.createdAt)}</time>
              </div>
              <p className="pre">{n.body}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="thread-empty">
          هنوز پیامی ثبت نشده است. برای افزودن جزئیات تکمیلی یا پرسش، از فرم زیر استفاده کنید.
        </p>
      )}

      {!admin && closed ? (
        <p className="thread-empty">این درخواست بسته شده است و امکان ثبت پیام جدید وجود ندارد.</p>
      ) : (
        <form className="form-stack thread-form" onSubmit={submit} noValidate>
          <label>
            {admin ? "ثبت پاسخ یا یادداشت" : "افزودن پیام یا توضیح تکمیلی"}
            <textarea
              name="note"
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={2000}
              required
              placeholder={
                admin ? "پاسخ خود به متقاضی یا یادداشت بررسی را بنویسید…" : "توضیح یا پرسش تازه خود را بنویسید…"
              }
            />
          </label>
          {admin && (
            <label className="consent">
              <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
              <span>یادداشت داخلی (فقط برای مدیران قابل مشاهده باشد و ایمیل نشود)</span>
            </label>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="button primary" disabled={busy}>
            {busy ? <LoaderCircle className="spin" size={15} /> : <Send size={15} />}
            {internal ? "ثبت یادداشت داخلی" : "ارسال پیام"}
          </button>
        </form>
      )}
    </section>
  );
}
