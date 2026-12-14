import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, ilike, lt, or } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { auditActionLabels } from "@/lib/audit";
import { AdminNav } from "@/components/admin-nav";
import { Kicker } from "@/components/brand";
import { escapeLike, faDateTime, faNumber } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "دفتر ممیزی", robots: { index: false } };
const PER = 30;

// Accepts an ISO day (YYYY-MM-DD) and returns a UTC boundary; ignores anything else.
function dayBoundary(value: string | undefined, end: boolean): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const at = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(at.getTime())) return undefined;
  if (end) at.setUTCDate(at.getUTCDate() + 1);
  return at;
}

export default async function AdminAudit({
  searchParams,
}: {
  searchParams: Promise<{
    action?: string;
    actor?: string;
    target?: string;
    from?: string;
    to?: string;
    page?: string;
  }>;
}) {
  await requireAdmin("/admin/audit");
  const sp = await searchParams;
  const action = sp.action && sp.action in auditActionLabels ? sp.action : "";
  const actor = (sp.actor ?? "").trim().slice(0, 120);
  const target = (sp.target ?? "").trim().slice(0, 120);
  const fromDay = sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from) ? sp.from : "";
  const toDay = sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to) ? sp.to : "";
  const from = dayBoundary(fromDay, false);
  const toExclusive = dayBoundary(toDay, true);

  const where = and(
    action ? eq(auditLogs.action, action) : undefined,
    actor ? ilike(auditLogs.actorEmail, `%${escapeLike(actor)}%`) : undefined,
    target
      ? or(ilike(auditLogs.targetId, `%${escapeLike(target)}%`), ilike(auditLogs.targetType, `%${escapeLike(target)}%`))
      : undefined,
    from ? gte(auditLogs.createdAt, from) : undefined,
    toExclusive ? lt(auditLogs.createdAt, toExclusive) : undefined,
  );

  const [{ total }] = await db.select({ total: count() }).from(auditLogs).where(where);
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number.parseInt(sp.page || "1", 10) || 1));
  const rows = await db
    .select()
    .from(auditLogs)
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(PER)
    .offset((page - 1) * PER);

  const filtered = Boolean(action || actor || target || fromDay || toDay);
  const href = (p: number) => {
    const qs = new URLSearchParams();
    if (p > 1) qs.set("page", String(p));
    if (action) qs.set("action", action);
    if (actor) qs.set("actor", actor);
    if (target) qs.set("target", target);
    if (fromDay) qs.set("from", fromDay);
    if (toDay) qs.set("to", toDay);
    return qs.toString() ? `/admin/audit?${qs.toString()}` : "/admin/audit";
  };

  return (
    <section className="shell dashboard">
      <div className="dashboard-head">
        <div>
          <Kicker>میز مدیریت اونیکس</Kicker>
          <h1>دفتر ممیزی</h1>
          <p>{faNumber(total)} رویداد {filtered ? "مطابق فیلتر" : "ثبت‌شده"} (تغییرات نقش، وضعیت، امنیت و خروجی داده)</p>
        </div>
      </div>
      <AdminNav current="/admin/audit" />
      <form className="dash-filter-form mb-4" action="/admin/audit" method="get">
        <select name="action" defaultValue={action} aria-label="فیلتر نوع رویداد" className="dash-select">
          <option value="">همه رویدادها</option>
          {Object.entries(auditActionLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <input name="actor" defaultValue={actor} placeholder="ایمیل انجام‌دهنده" aria-label="فیلتر انجام‌دهنده" />
        <input name="target" defaultValue={target} placeholder="نوع یا شناسه هدف" aria-label="فیلتر هدف" />
        <input type="date" name="from" defaultValue={fromDay} aria-label="از تاریخ" />
        <input type="date" name="to" defaultValue={toDay} aria-label="تا تاریخ" />
        <button className="button secondary" type="submit">
          اعمال
        </button>
        {filtered && (
          <Link href="/admin/audit" className="text-link">
            حذف فیلتر
          </Link>
        )}
      </form>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>رویداد</th>
              <th>انجام‌دهنده</th>
              <th>هدف</th>
              <th>جزئیات</th>
              <th>زمان</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const metaStr = Object.entries(r.metadata ?? {})
                .filter(([, v]) => v !== "" && v !== null && v !== undefined)
                .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
                .join(" · ")
                .slice(0, 240);
              return (
                <tr key={r.id}>
                  <td>
                    <span className="status-tag">{auditActionLabels[r.action] ?? r.action}</span>
                  </td>
                  <td dir="ltr">{r.actorEmail || "—"}</td>
                  <td dir="ltr">
                    <code>
                      {r.targetType}
                      {r.targetId ? `:${r.targetId.slice(0, 12)}` : ""}
                    </code>
                  </td>
                  <td className="audit-meta" dir="ltr">
                    {metaStr || "—"}
                  </td>
                  <td>{faDateTime(r.createdAt)}</td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td colSpan={5} className="empty-cell">
                  {filtered ? "رویدادی با این فیلتر پیدا نشد." : "رویدادی ثبت نشده است."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav className="pagination">
          {page > 1 && (
            <Link className="section-link" href={href(page - 1)}>
              قبلی
            </Link>
          )}
          <span>
            صفحه {faNumber(page)} از {faNumber(pages)}
          </span>
          {page < pages && (
            <Link className="section-link" href={href(page + 1)}>
              بعدی
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
