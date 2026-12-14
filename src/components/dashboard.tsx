"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { ChevronDown, Download, Inbox, LoaderCircle, LogOut, Search } from "lucide-react";
import {
  applicationStatusLabels,
  applicationTransitions,
  nextPrimaryInquiryStatus,
  priorityLabels,
  statusLabels,
  workflow,
  type ApplicationStatus,
  type Priority,
  type WorkflowStatus,
} from "@/lib/workflow";
import { faDate, faNumber, serviceName, services } from "@/lib/catalog";
import { jobTitle } from "@/lib/content";
import { AdminNav } from "./admin-nav";
import { Kicker } from "./brand";
import { ConsultButton, TrackButton } from "./controls";

export type InquiryRow = {
  id: string;
  name: string;
  email: string;
  company: string;
  service: string;
  reference: string;
  status: WorkflowStatus;
  priority: Priority;
  createdAt: string;
  message: string;
};

function UpdateStatus({ item }: { item: InquiryRow }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const next = nextPrimaryInquiryStatus(item.status);
  if (!next) return null;

  async function update() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/inquiries/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next, previous: item.status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setConfirm(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تغییر وضعیت انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {confirm ? (
        <div className="admin-confirm">
          <span>انتقال درخواست به «{statusLabels[next]}»؟</span>
          <button type="button" className="button primary" disabled={busy} onClick={() => void update()}>
            {busy ? <LoaderCircle className="spin" size={14} /> : "تأیید تغییر"}
          </button>
          <button type="button" className="button secondary" disabled={busy} onClick={() => setConfirm(false)}>
            انصراف
          </button>
        </div>
      ) : (
        <button type="button" className="button secondary" onClick={() => setConfirm(true)}>
          مرحله بعد: {statusLabels[next]}
        </button>
      )}
      {error && (
        <div role="alert" className="form-error">
          {error}
        </div>
      )}
    </div>
  );
}

export type ApplicationRow = {
  id: string;
  reference: string;
  jobId: string;
  name: string;
  email: string;
  link: string;
  message: string;
  status: ApplicationStatus;
  createdAt: string;
};

export function ApplicationStatusControl({ item, withNote = false }: { item: ApplicationRow; withNote?: boolean }) {
  const allowed = applicationTransitions[item.status];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [target, setTarget] = useState<ApplicationStatus>(allowed[0] ?? item.status);
  const router = useRouter();

  if (!allowed.length) return null;

  async function save() {
    if (busy || target === item.status) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/applications/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: target, previous: item.status, note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setNote("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تغییر وضعیت انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-status-ctrl">
      <label className="app-status-label">
        انتقال به مرحله:
        <select value={target} onChange={(e) => setTarget(e.target.value as ApplicationStatus)} disabled={busy}>
          {allowed.map((st) => (
            <option key={st} value={st}>
              {applicationStatusLabels[st]}
            </option>
          ))}
        </select>
      </label>
      {withNote && (
        <label className="app-status-label">
          یادداشت برای این مرحله (اختیاری):
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={3}
            disabled={busy}
            placeholder="مثلاً: زمان مصاحبه هماهنگ شد."
          />
        </label>
      )}
      <button
        type="button"
        className="button secondary"
        disabled={busy || target === item.status}
        onClick={() => void save()}
      >
        {busy ? <LoaderCircle className="spin" size={14} /> : "ثبت وضعیت"}
      </button>
      {error && (
        <div role="alert" className="form-error">
          {error}
        </div>
      )}
    </div>
  );
}

function AdminOverview({ counts, applicationTotal }: { counts: Record<string, number>; applicationTotal: number }) {
  return (
    <div className="stat-strip stat-strip-6">
      {workflow.map((s) => (
        <Link key={s} href={`/account?status=${s}`} className="stat-cell">
          <span>{statusLabels[s]}</span>
          <strong>{faNumber(counts[s] ?? 0)}</strong>
        </Link>
      ))}
      <Link href="/admin/applications" className="stat-cell">
        <span>درخواست استخدام</span>
        <strong>{faNumber(applicationTotal)}</strong>
      </Link>
    </div>
  );
}

export function ApplicationsList({
  items,
  total,
  manage = false,
}: {
  items: ApplicationRow[];
  total?: number;
  manage?: boolean;
}) {
  return (
    <section className="applications">
      <div className="dashboard-bar">
        <strong>درخواست‌های استخدام</strong>
        <div className="dash-meta-actions">
          <span>
            {faNumber(items.length)} مورد{total !== undefined && total > items.length ? ` از ${faNumber(total)}` : ""}
          </span>
          {manage && (
            <a className="section-link" href="/api/admin/export?type=applications" download>
              <Download size={14} />
              خروجی CSV
            </a>
          )}
          {manage && total !== undefined && total > 5000 && (
            <span className="status-tag">حداکثر ۵۰۰۰ ردیف</span>
          )}
        </div>
      </div>
      {items.length ? (
        items.map((a) => (
          <details className="inquiry-row" key={a.id}>
            <summary>
              <ChevronDown className="row-arrow" size={15} />
              <strong>{jobTitle(a.jobId)}</strong>
              <span className="status-tag">{a.name}</span>
              <span className="status-tag stage">{applicationStatusLabels[a.status]}</span>
              <time>{faDate(a.createdAt)}</time>
            </summary>
            <div className="row-detail">
              <dl>
                <div>
                  <dt>کد:</dt>
                  <dd dir="ltr">
                    <code>{a.reference}</code>
                  </dd>
                </div>
                <div>
                  <dt>ایمیل:</dt>
                  <dd dir="ltr">{a.email}</dd>
                </div>
                {a.link && (
                  <div>
                    <dt>پیوند:</dt>
                    <dd dir="ltr">
                      <a className="text-link" href={a.link} target="_blank" rel="noopener noreferrer nofollow">
                        {a.link.slice(0, 60)}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
              <p>{a.message}</p>
              {manage && (
                <div className="row-actions">
                  <Link className="text-link" href={`/admin/applications/${a.id}`}>
                    جزئیات و سابقه بررسی
                  </Link>
                  <ApplicationStatusControl key={a.status} item={a} />
                </div>
              )}
            </div>
          </details>
        ))
      ) : (
        <div className="empty-state">
          <Inbox size={28} />
          <h3>درخواست استخدامی ثبت نشده است</h3>
        </div>
      )}
    </section>
  );
}

export function Dashboard({
  name,
  admin,
  records,
  status,
  service = "",
  query = "",
  page,
  total,
  counts = {},
  applicationTotal = 0,
}: {
  name: string;
  admin: boolean;
  records: InquiryRow[];
  status: string;
  service?: string;
  query?: string;
  page: number;
  total: number;
  counts?: Record<string, number>;
  applicationTotal?: number;
}) {
  const pages = Math.max(1, Math.ceil(total / 10));
  const route = (p: number, s = status, sv = service, q = query) => {
    const sp = new URLSearchParams();
    sp.set("page", String(p));
    if (s) sp.set("status", s);
    if (sv) sp.set("service", sv);
    if (q) sp.set("q", q);
    return `/account?${sp.toString()}`;
  };

  return (
    <section className="shell dashboard">
      <div className="dashboard-head">
        <div>
          <Kicker>{admin ? "میز مدیریت اونیکس" : "فضای همکاری اونیکس"}</Kicker>
          <h1>{name}، خوش آمدید.</h1>
          <p>
            {admin
              ? "درخواست‌های همکاری را بررسی کنید و گردش کار آن‌ها را پیش ببرید."
              : "از اینجا می‌توانید درخواست‌های ثبت‌شده در حساب‌تان را پیگیری و مدیریت کنید."}
          </p>
        </div>
        <div className="dashboard-actions">
          <ConsultButton>درخواست جدید</ConsultButton>
          {!admin && (
            <Link className="button secondary" href="/account/settings">
              تنظیمات
            </Link>
          )}
          <button type="button" className="button secondary" onClick={() => signOut({ redirectTo: "/account" })}>
            <LogOut size={14} />
            خروج
          </button>
        </div>
      </div>

      {admin && <AdminNav current="/account" />}
      {admin && <AdminOverview counts={counts} applicationTotal={applicationTotal} />}

      <div className="dashboard-tools">
        <form className="dash-filter-form" action="/account" method="get" role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <label className="search-box dash-search">
            <Search size={15} />
            <input
              name="q"
              defaultValue={query}
              placeholder="جستجو با کد پیگیری، نام یا سازمان…"
              aria-label="جستجوی درخواست"
            />
          </label>
          <select name="service" defaultValue={service} aria-label="فیلتر حوزه همکاری" className="dash-select">
            <option value="">همه خدمات</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          <button className="button secondary" type="submit">
            اعمال
          </button>
          {(query || service || status) && (
            <Link href="/account" className="text-link">
              حذف فیلتر
            </Link>
          )}
        </form>
        {admin && (
          <a className="section-link" href="/api/admin/export?type=inquiries" download>
            <Download size={14} />
            خروجی CSV
          </a>
        )}
        {admin && total > 5000 && <span className="status-tag">حداکثر ۵۰۰۰ ردیف</span>}
      </div>

      <div className="dashboard-bar">
        <div className="filter-tabs">
          <Link href={route(1, "")} className={!status ? "selected" : ""}>
            همه درخواست‌ها
          </Link>
          {workflow.map((s) => (
            <Link key={s} href={route(1, s)} className={status === s ? "selected" : ""}>
              {statusLabels[s]}
            </Link>
          ))}
        </div>
        <span>{faNumber(total)} درخواست</span>
      </div>

      {records.length ? (
        <div>
          {records.map((r) => (
            <details className="inquiry-row" key={r.id}>
              <summary>
                <ChevronDown className="row-arrow" size={15} />
                <strong>{serviceName(r.service)}</strong>
                <span className={`status-tag ${r.status === "cancelled" ? "is-danger" : ""}`}>
                  {statusLabels[r.status]}
                </span>
                {admin && r.priority !== "normal" && (
                  <span className={`status-tag prio-${r.priority}`}>{priorityLabels[r.priority]}</span>
                )}
                <time>{faDate(r.createdAt)}</time>
              </summary>
              <div className="row-detail">
                <dl>
                  <div>
                    <dt>کد پیگیری:</dt>
                    <dd dir="ltr">
                      <code>{r.reference}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>ثبت‌کننده:</dt>
                    <dd>{r.name}</dd>
                  </div>
                  <div>
                    <dt>ایمیل:</dt>
                    <dd dir="ltr">{r.email}</dd>
                  </div>
                  {r.company && (
                    <div>
                      <dt>سازمان:</dt>
                      <dd>{r.company}</dd>
                    </div>
                  )}
                </dl>
                <p>{r.message}</p>
                <div className="row-actions">
                  <Link className="text-link" href={`/account/inquiries/${r.id}`}>
                    مشاهده جزئیات و گفت‌وگو
                  </Link>
                  {admin && <UpdateStatus key={r.status} item={r} />}
                </div>
              </div>
            </details>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Inbox size={32} />
          <h3>{status || query || service ? "درخواستی با این فیلتر پیدا نشد" : "هنوز درخواستی ثبت نشده است"}</h3>
          <p>
            {status || query || service
              ? "برای مشاهده بقیه موارد، فیلترها را بردارید."
              : "با ثبت یک درخواست، مسیر همکاری خود با اونیکس را شروع کنید."}
          </p>
          {status || query || service ? (
            <Link href="/account" className="button secondary">
              همه درخواست‌ها
            </Link>
          ) : (
            <ConsultButton>ثبت اولین درخواست</ConsultButton>
          )}
        </div>
      )}

      {pages > 1 && (
        <nav className="pagination">
          {page > 1 && (
            <Link className="section-link" href={route(page - 1)}>
              قبلی
            </Link>
          )}
          <span>
            صفحه {faNumber(page)} از {faNumber(pages)}
          </span>
          {page < pages && (
            <Link className="section-link" href={route(page + 1)}>
              بعدی
            </Link>
          )}
        </nav>
      )}
      <div className="mt-5">
        <TrackButton />
      </div>
    </section>
  );
}
