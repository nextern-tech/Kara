import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq, gte, sql } from "drizzle-orm";
import { ArrowLeft, Download } from "lucide-react";
import { db } from "@/db";
import { applications, inquiries, subscribers, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { AdminNav } from "@/components/admin-nav";
import { Kicker } from "@/components/brand";
import { ApplicationsList } from "@/components/dashboard";
import { faDate, faNumber, serviceName, services } from "@/lib/catalog";
import { statusLabels, workflow } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل مدیریت", robots: { index: false } };

export default async function AdminPage() {
  await requireAdmin("/admin");
  const [byStatus, byService, [userTotal], [recentTotal], [appTotal], [subTotal], latestUsers, recentApps] =
    await Promise.all([
      db.select({ key: inquiries.status, total: count() }).from(inquiries).groupBy(inquiries.status),
      db.select({ key: inquiries.service, total: count() }).from(inquiries).groupBy(inquiries.service),
      db.select({ total: count() }).from(users),
      db
        .select({ total: count() })
        .from(inquiries)
        .where(gte(inquiries.createdAt, sql`now() - interval '7 days'`)),
      db.select({ total: count() }).from(applications),
      db.select({ total: count() }).from(subscribers).where(eq(subscribers.status, "active")),
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          status: users.status,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt))
        .limit(8),
      db.select().from(applications).orderBy(desc(applications.createdAt)).limit(5),
    ]);

  const st = Object.fromEntries(byStatus.map((r) => [r.key, r.total]));
  const sv = Object.fromEntries(byService.map((r) => [r.key, r.total]));
  const totalInquiries = byStatus.reduce((a, r) => a + r.total, 0);
  const max = Math.max(1, ...byService.map((r) => r.total));

  return (
    <section className="shell dashboard">
      <div className="dashboard-head">
        <div>
          <Kicker>میز مدیریت اونیکس</Kicker>
          <h1>نمای کلی</h1>
          <p>آمار زنده درخواست‌ها، کاربران، استخدام و خبرنامه از پایگاه داده.</p>
        </div>
        <div className="dashboard-actions">
          <a className="button secondary" href="/api/admin/export?type=inquiries" download>
            <Download size={14} />
            خروجی درخواست‌ها
          </a>
          <Link className="button primary" href="/account">
            مدیریت درخواست‌ها
            <ArrowLeft size={15} />
          </Link>
        </div>
      </div>
      <AdminNav current="/admin" />
      <div className="stat-strip stat-strip-6">
        <div className="stat-cell">
          <span>کل درخواست‌ها</span>
          <strong>{faNumber(totalInquiries)}</strong>
        </div>
        <div className="stat-cell">
          <span>۷ روز اخیر</span>
          <strong>{faNumber(recentTotal.total)}</strong>
        </div>
        <div className="stat-cell">
          <span>تکمیل‌شده</span>
          <strong>{faNumber(st.completed ?? 0)}</strong>
        </div>
        <Link href="/admin/applications" className="stat-cell">
          <span>درخواست استخدام</span>
          <strong>{faNumber(appTotal.total)}</strong>
        </Link>
        <Link href="/admin/users" className="stat-cell">
          <span>کاربران</span>
          <strong>{faNumber(userTotal.total)}</strong>
        </Link>
        <Link href="/admin/subscribers" className="stat-cell">
          <span>مشترکین فعال</span>
          <strong>{faNumber(subTotal.total)}</strong>
        </Link>
      </div>
      <div className="settings-grid">
        <div className="form-card">
          <h2>گردش کار درخواست‌ها</h2>
          {workflow.map((s) => (
            <Link key={s} href={`/account?status=${s}`} className="bar-row">
              <span>{statusLabels[s]}</span>
              <i style={{ width: `${((st[s] ?? 0) / Math.max(1, totalInquiries)) * 100}%` }} />
              <b>{faNumber(st[s] ?? 0)}</b>
            </Link>
          ))}
        </div>
        <div className="form-card">
          <h2>تقاضا بر اساس خدمت</h2>
          {services.map((s) => (
            <div key={s.id} className="bar-row">
              <span>{serviceName(s.id)}</span>
              <i style={{ width: `${((sv[s.id] ?? 0) / max) * 100}%` }} />
              <b>{faNumber(sv[s.id] ?? 0)}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="applications">
        <div className="dashboard-bar">
          <strong>کاربران جدید</strong>
          <Link href="/admin/users" className="text-link">
            مشاهده همه ({faNumber(userTotal.total)})
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>نام</th>
                <th>ایمیل</th>
                <th>نقش</th>
                <th>وضعیت</th>
                <th>تاریخ عضویت</th>
              </tr>
            </thead>
            <tbody>
              {latestUsers.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td dir="ltr">{u.email}</td>
                  <td>{u.role === "admin" ? "مدیر" : "عضو"}</td>
                  <td>
                    <span className={`status-tag ${u.status === "suspended" ? "is-danger" : "stage"}`}>
                      {u.status === "suspended" ? "معلق" : "فعال"}
                    </span>
                  </td>
                  <td>{faDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ApplicationsList
        items={recentApps.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() }))}
        total={appTotal.total}
        manage
      />
    </section>
  );
}
