import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { applications } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { AdminNav } from "@/components/admin-nav";
import { Kicker } from "@/components/brand";
import { ApplicationsList } from "@/components/dashboard";
import { jobs } from "@/lib/content";
import { escapeLike, faNumber } from "@/lib/format";
import { applicationStatusLabels, applicationWorkflow, type ApplicationStatus } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "درخواست‌های استخدام", robots: { index: false } };
const PER = 20;

export default async function AdminApplications({
  searchParams,
}: {
  searchParams: Promise<{ job?: string; status?: string; q?: string; page?: string }>;
}) {
  await requireAdmin("/admin/applications");
  const sp = await searchParams;
  const selected = jobs.some((j) => j.id === sp.job) ? sp.job! : "";
  const status = applicationWorkflow.includes(sp.status as ApplicationStatus)
    ? (sp.status as ApplicationStatus)
    : undefined;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const escaped = escapeLike(q);

  const where = and(
    selected ? eq(applications.jobId, selected) : undefined,
    status ? eq(applications.status, status) : undefined,
    q
      ? or(
          ilike(applications.reference, `%${escaped}%`),
          ilike(applications.name, `%${escaped}%`),
          ilike(applications.email, `%${escaped}%`),
        )
      : undefined,
  );

  const [[{ total }], perJob] = await Promise.all([
    db.select({ total: count() }).from(applications).where(where),
    db.select({ jobId: applications.jobId, total: count() }).from(applications).groupBy(applications.jobId),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number.parseInt(sp.page || "1", 10) || 1));
  const rows = await db
    .select()
    .from(applications)
    .where(where)
    .orderBy(desc(applications.createdAt))
    .limit(PER)
    .offset((page - 1) * PER);

  const counts = Object.fromEntries(perJob.map((r) => [r.jobId, r.total]));
  const link = (j: string, st: string, p = 1) => {
    const qs = new URLSearchParams();
    if (j) qs.set("job", j);
    if (st) qs.set("status", st);
    if (q) qs.set("q", q);
    if (p > 1) qs.set("page", String(p));
    return qs.toString() ? `/admin/applications?${qs.toString()}` : "/admin/applications";
  };

  return (
    <section className="shell dashboard">
      <div className="dashboard-head">
        <div>
          <Kicker>میز مدیریت اونیکس</Kicker>
          <h1>درخواست‌های استخدام</h1>
          <p>
            {faNumber(total)} درخواست{(selected || status || q) && " مطابق فیلتر"}
          </p>
        </div>
      </div>
      <AdminNav current="/admin/applications" />
      <form className="search-box admin-search" role="search" action="/admin/applications">
        {selected && <input type="hidden" name="job" value={selected} />}
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={q} placeholder="جستجو با کد، نام یا ایمیل…" aria-label="جستجوی متقاضی" />
        <button className="button secondary">جستجو</button>
      </form>
      <div className="filter-tabs job-filter">
        <Link href={link("", status || "")} className={!selected ? "selected" : ""}>
          همه موقعیت‌ها
        </Link>
        {jobs.map((j) => (
          <Link key={j.id} href={link(j.id, status || "")} className={selected === j.id ? "selected" : ""}>
            {j.title} ({faNumber(counts[j.id] ?? 0)})
          </Link>
        ))}
      </div>
      <div className="filter-tabs job-filter mt-2">
        <Link href={link(selected, "")} className={!status ? "selected" : ""}>
          همه وضعیت‌ها
        </Link>
        {applicationWorkflow.map((st) => (
          <Link key={st} href={link(selected, st)} className={status === st ? "selected" : ""}>
            {applicationStatusLabels[st]}
          </Link>
        ))}
      </div>
      <ApplicationsList
        items={rows.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() }))}
        total={total}
        manage
      />
      {pages > 1 && (
        <nav className="pagination">
          {page > 1 && (
            <Link className="section-link" href={link(selected, status || "", page - 1)}>
              قبلی
            </Link>
          )}
          <span>
            صفحه {faNumber(page)} از {faNumber(pages)}
          </span>
          {page < pages && (
            <Link className="section-link" href={link(selected, status || "", page + 1)}>
              بعدی
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
