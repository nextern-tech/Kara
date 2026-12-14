import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { applicationHistory, applications, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { AdminNav } from "@/components/admin-nav";
import { Kicker } from "@/components/brand";
import { ApplicationStatusControl } from "@/components/dashboard";
import { jobTitle } from "@/lib/content";
import { faDateTime } from "@/lib/format";
import { applicationStatusLabels, mailStatusLabels } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "جزئیات درخواست استخدام", robots: { index: false } };

export default async function ApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("/admin/applications");
  const raw = (await params).id;
  const id = z.uuid().safeParse(raw);
  if (!id.success) notFound();

  const [item] = await db.select().from(applications).where(eq(applications.id, id.data)).limit(1);
  if (!item) notFound();

  const history = await db
    .select({
      id: applicationHistory.id,
      fromStatus: applicationHistory.fromStatus,
      status: applicationHistory.status,
      note: applicationHistory.note,
      createdAt: applicationHistory.createdAt,
      actorEmail: users.email,
    })
    .from(applicationHistory)
    .leftJoin(users, eq(users.id, applicationHistory.actorId))
    .where(eq(applicationHistory.applicationId, item.id))
    .orderBy(asc(applicationHistory.createdAt));

  return (
    <section className="shell dashboard">
      <div className="dashboard-head">
        <div>
          <Kicker>درخواست استخدام · {jobTitle(item.jobId)}</Kicker>
          <h1>{item.name}</h1>
          <p className="ref-line">
            <code dir="ltr">{item.reference}</code> ·{" "}
            <span className="status-tag">{applicationStatusLabels[item.status]}</span>
          </p>
        </div>
        <Link className="section-link" href="/admin/applications">
          بازگشت به فهرست
          <ArrowLeft size={15} />
        </Link>
      </div>
      <AdminNav current="/admin/applications" />
      <div className="detail-columns inquiry-detail">
        <div className="inquiry-main-col">
          <article className="form-card">
            <h2>معرفی و سابقه متقاضی</h2>
            <p className="pre">{item.message}</p>
            <dl className="kv">
              <div>
                <dt>ایمیل</dt>
                <dd dir="ltr">{item.email}</dd>
              </div>
              {item.link && (
                <div>
                  <dt>پیوند نمونه‌کار</dt>
                  <dd dir="ltr">
                    <a className="text-link" href={item.link} target="_blank" rel="noopener noreferrer nofollow">
                      {item.link}
                    </a>
                  </dd>
                </div>
              )}
              <div>
                <dt>موقعیت</dt>
                <dd>{jobTitle(item.jobId)}</dd>
              </div>
              <div>
                <dt>تاریخ ثبت</dt>
                <dd>{faDateTime(item.createdAt)}</dd>
              </div>
              <div>
                <dt>آخرین بروزرسانی</dt>
                <dd>{faDateTime(item.updatedAt)}</dd>
              </div>
              <div>
                <dt>وضعیت رسید ایمیل</dt>
                <dd>{mailStatusLabels[item.mailStatus] ?? item.mailStatus}</dd>
              </div>
            </dl>
          </article>
        </div>
        <aside className="detail-aside">
          <h3>سابقه بررسی</h3>
          <ol className="timeline">
            {history.map((h) => (
              <li key={h.id} className="done">
                <span>
                  <strong>{applicationStatusLabels[h.status]}</strong>
                  {h.fromStatus && (
                    <small className="text-muted">
                      {" "}
                      از {applicationStatusLabels[h.fromStatus]}
                    </small>
                  )}
                  {h.actorEmail && (
                    <small className="text-muted" dir="ltr">
                      {" "}
                      · {h.actorEmail}
                    </small>
                  )}
                  {h.note && <p className="timeline-note">{h.note}</p>}
                </span>
                <time>{faDateTime(h.createdAt)}</time>
              </li>
            ))}
          </ol>
          <ApplicationStatusControl
            key={`${item.status}-${history.length}`}
            item={{ ...item, createdAt: item.createdAt.toISOString() }}
            withNote
          />
        </aside>
      </div>
    </section>
  );
}
