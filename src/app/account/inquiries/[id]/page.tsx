import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { ArrowLeft, CheckCircle2, Circle, XCircle } from "lucide-react";
import { db } from "@/db";
import { inquiries, inquiryHistory, inquiryNotes, users } from "@/db/schema";
import { requireSession } from "@/lib/admin";
import { Kicker } from "@/components/brand";
import { InquiryControls } from "@/components/inquiry-controls";
import { InquiryThread } from "@/components/inquiry-thread";
import { serviceName } from "@/lib/catalog";
import { faDate, faDateTime } from "@/lib/format";
import { mailStatusLabels, primaryWorkflow, priorityLabels, statusLabels } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "جزئیات درخواست", robots: { index: false } };

export default async function InquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  const rawId = (await params).id;
  const session = await requireSession(`/account/inquiries/${encodeURIComponent(rawId)}`);
  const id = z.uuid().safeParse(rawId);
  if (!id.success) notFound();

  const [item] = await db.select().from(inquiries).where(eq(inquiries.id, id.data)).limit(1);
  const admin = session.user.role === "admin";
  // Members may only open their own requests; a 404 avoids confirming that other IDs exist.
  if (!item || (!admin && item.userId !== session.user.id)) notFound();

  const [history, notes, admins] = await Promise.all([
    db
      .select({
        id: inquiryHistory.id,
        fromStatus: inquiryHistory.fromStatus,
        status: inquiryHistory.status,
        note: inquiryHistory.note,
        createdAt: inquiryHistory.createdAt,
      })
      .from(inquiryHistory)
      .where(eq(inquiryHistory.inquiryId, item.id))
      .orderBy(asc(inquiryHistory.createdAt)),
    db
      .select({
        id: inquiryNotes.id,
        authorName: inquiryNotes.authorName,
        authorRole: inquiryNotes.authorRole,
        body: inquiryNotes.body,
        internal: inquiryNotes.internal,
        createdAt: inquiryNotes.createdAt,
      })
      .from(inquiryNotes)
      .where(
        admin
          ? eq(inquiryNotes.inquiryId, item.id)
          : and(eq(inquiryNotes.inquiryId, item.id), eq(inquiryNotes.internal, false)),
      )
      .orderBy(asc(inquiryNotes.createdAt)),
    admin
      ? db
          .select({ id: users.id, name: users.name })
          .from(users)
          .where(and(eq(users.role, "admin"), eq(users.status, "active")))
          .orderBy(asc(users.name))
      : Promise.resolve([]),
  ]);

  const reached = new Map(history.map((h) => [h.status, h.createdAt]));
  const closed = item.status === "completed" || item.status === "cancelled";

  return (
    <section className="shell dashboard">
      <div className="dashboard-head">
        <div>
          <Kicker>جزئیات درخواست</Kicker>
          <h1>{serviceName(item.service)}</h1>
          <p className="ref-line">
            <code dir="ltr">{item.reference}</code> ·{" "}
            <span className={`status-tag ${item.status === "cancelled" ? "is-danger" : ""}`}>
              {statusLabels[item.status]}
            </span>
            {admin && <span className={`status-tag prio-${item.priority}`}>{priorityLabels[item.priority]}</span>}
          </p>
        </div>
        <Link className="section-link" href="/account">
          بازگشت به درخواست‌ها
          <ArrowLeft size={15} />
        </Link>
      </div>
      <div className="detail-columns inquiry-detail">
        <div className="inquiry-main-col">
          <article className="form-card">
            <h2>شرح درخواست</h2>
            <p className="pre">{item.message}</p>
            <dl className="kv">
              <div>
                <dt>ثبت‌کننده</dt>
                <dd>{item.name}</dd>
              </div>
              <div>
                <dt>ایمیل</dt>
                <dd dir="ltr">{item.email}</dd>
              </div>
              {item.company && (
                <div>
                  <dt>سازمان</dt>
                  <dd>{item.company}</dd>
                </div>
              )}
              <div>
                <dt>تاریخ ثبت</dt>
                <dd>{faDateTime(item.createdAt)}</dd>
              </div>
              <div>
                <dt>آخرین بروزرسانی</dt>
                <dd>{faDateTime(item.updatedAt)}</dd>
              </div>
              {admin && (
                <div>
                  <dt>وضعیت رسید ایمیل</dt>
                  <dd>{mailStatusLabels[item.mailStatus] ?? item.mailStatus}</dd>
                </div>
              )}
            </dl>
          </article>
          <InquiryThread
            inquiryId={item.id}
            admin={admin}
            closed={closed}
            initialNotes={notes.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() }))}
          />
        </div>
        <aside className="detail-aside">
          <h3>مسیر درخواست</h3>
          <ol className="timeline">
            {primaryWorkflow.map((s) => {
              const at = reached.get(s);
              return (
                <li key={s} className={at ? "done" : ""}>
                  {at ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                  <span>{statusLabels[s]}</span>
                  {at && <time>{faDate(at)}</time>}
                </li>
              );
            })}
            {item.status === "cancelled" && (
              <li className="cancelled">
                <XCircle size={17} />
                <span>{statusLabels.cancelled}</span>
                {reached.get("cancelled") && <time>{faDate(reached.get("cancelled")!)}</time>}
              </li>
            )}
          </ol>

          {history.some((h) => h.note) && (
            <div className="history-notes">
              <h4>سابقه تغییرات</h4>
              <ul>
                {history.map((h) => (
                  <li key={h.id}>
                    <div>
                      <strong>{statusLabels[h.status]}</strong>
                      <time>{faDateTime(h.createdAt)}</time>
                    </div>
                    {h.note && <p>{h.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <InquiryControls
            key={`${item.status}-${item.priority}-${item.assigneeId ?? ""}`}
            id={item.id}
            status={item.status}
            priority={item.priority}
            assigneeId={item.assigneeId}
            admins={admins}
            isAdmin={admin}
          />
        </aside>
      </div>
    </section>
  );
}
