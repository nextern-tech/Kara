import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, ilike } from "drizzle-orm";
import { Download } from "lucide-react";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { AdminNav } from "@/components/admin-nav";
import { Kicker } from "@/components/brand";
import { SubscriberDelete } from "@/components/subscriber-delete";
import { escapeLike, faDate, faNumber } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مشترکین خبرنامه", robots: { index: false } };
const PER = 25;

export default async function AdminSubscribers({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireAdmin("/admin/subscribers");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const status = sp.status === "active" || sp.status === "unsubscribed" ? sp.status : undefined;
  const where = and(
    q ? ilike(subscribers.email, `%${escapeLike(q)}%`) : undefined,
    status ? eq(subscribers.status, status) : undefined,
  );

  const [{ total }] = await db.select({ total: count() }).from(subscribers).where(where);
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number.parseInt(sp.page || "1", 10) || 1));
  const rows = await db
    .select()
    .from(subscribers)
    .where(where)
    .orderBy(desc(subscribers.createdAt))
    .limit(PER)
    .offset((page - 1) * PER);

  const href = (p: number, st = status || "") => {
    const qs = new URLSearchParams();
    if (p > 1) qs.set("page", String(p));
    if (st) qs.set("status", st);
    if (q) qs.set("q", q);
    return qs.toString() ? `/admin/subscribers?${qs.toString()}` : "/admin/subscribers";
  };

  return (
    <section className="shell dashboard">
      <div className="dashboard-head">
        <div>
          <Kicker>میز مدیریت اونیکس</Kicker>
          <h1>مشترکین خبرنامه</h1>
          <p>{faNumber(total)} رکورد</p>
        </div>
        <a className="button secondary" href="/api/admin/export?type=subscribers" download>
          <Download size={14} />
          خروجی CSV فعال‌ها
        </a>
      </div>
      <AdminNav current="/admin/subscribers" />
      <div className="dashboard-tools">
        <form className="search-box admin-search" role="search" action="/admin/subscribers">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder="جستجوی ایمیل…" aria-label="جستجوی مشترک" />
          <button className="button secondary">جستجو</button>
        </form>
        <div className="filter-tabs">
          <Link href={href(1, "")} className={!status ? "selected" : ""}>
            همه
          </Link>
          <Link href={href(1, "active")} className={status === "active" ? "selected" : ""}>
            فعال
          </Link>
          <Link href={href(1, "unsubscribed")} className={status === "unsubscribed" ? "selected" : ""}>
            لغوشده
          </Link>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>ایمیل</th>
              <th>وضعیت</th>
              <th>تاریخ عضویت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.email}>
                <td dir="ltr">{r.email}</td>
                <td>
                  <span className={`status-tag ${r.status === "unsubscribed" ? "is-danger" : "stage"}`}>
                    {r.status === "active" ? "فعال" : "لغوشده"}
                  </span>
                </td>
                <td>{faDate(r.createdAt)}</td>
                <td>
                  <SubscriberDelete email={r.email} />
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={4} className="empty-cell">
                  مشترکی پیدا نشد.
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
