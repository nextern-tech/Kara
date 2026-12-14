import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { inquiries, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { AdminNav } from "@/components/admin-nav";
import { Kicker } from "@/components/brand";
import { RoleToggle } from "@/components/role-toggle";
import { escapeLike, faDate, faNumber } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت کاربران", robots: { index: false } };
const PER = 20;

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const session = await requireAdmin("/admin/users");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const escaped = escapeLike(q);
  const where = q ? or(ilike(users.name, `%${escaped}%`), ilike(users.email, `%${escaped}%`)) : undefined;
  const [{ total }] = await db.select({ total: count() }).from(users).where(where);
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number.parseInt(sp.page || "1", 10) || 1));
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
      requests: count(inquiries.id),
    })
    .from(users)
    .leftJoin(inquiries, eq(inquiries.userId, users.id))
    .where(where)
    .groupBy(users.id)
    .orderBy(desc(users.createdAt))
    .limit(PER)
    .offset((page - 1) * PER);

  const href = (p: number) => `/admin/users?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <section className="shell dashboard">
      <div className="dashboard-head">
        <div>
          <Kicker>میز مدیریت اونیکس</Kicker>
          <h1>کاربران</h1>
          <p>
            {faNumber(total)} حساب{q && ` برای «${q}»`}
          </p>
        </div>
      </div>
      <AdminNav current="/admin/users" />
      <form className="search-box admin-search" role="search">
        <input name="q" defaultValue={q} placeholder="جستجوی نام یا ایمیل…" aria-label="جستجوی کاربر" />
        <button className="button secondary">جستجو</button>
      </form>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>نام</th>
              <th>ایمیل</th>
              <th>درخواست‌ها</th>
              <th>عضویت</th>
              <th>آخرین ورود</th>
              <th>نقش</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td dir="ltr">{u.email}</td>
                <td>{faNumber(u.requests)}</td>
                <td>{faDate(u.createdAt)}</td>
                <td>{u.lastLoginAt ? faDate(u.lastLoginAt) : "—"}</td>
                <td>
                  <span className="status-tag">{u.role === "admin" ? "مدیر" : "عضو"}</span>
                </td>
                <td>
                  <span className={`status-tag ${u.status === "suspended" ? "is-danger" : "stage"}`}>
                    {u.status === "suspended" ? "معلق" : "فعال"}
                  </span>
                </td>
                <td>
                  <RoleToggle id={u.id} role={u.role} status={u.status} self={u.id === session.user.id} />
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={8} className="empty-cell">
                  کاربری پیدا نشد.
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
