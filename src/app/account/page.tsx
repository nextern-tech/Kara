import type { Metadata } from "next";
import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { applications, inquiries } from "@/db/schema";
import { serviceKeys, workflow, type WorkflowStatus } from "@/lib/validation";
import { escapeLike } from "@/lib/format";
import { AuthShell } from "@/components/auth-shell";
import { Dashboard } from "@/components/dashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "حساب کاربری", robots: { index: false, follow: false } };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string; status?: string; service?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const session = await auth();
  const token = typeof params.reset === "string" && /^[a-f0-9]{64}$/.test(params.reset) ? params.reset : undefined;
  if (!session?.user || token) return <AuthShell token={token} />;

  const admin = session.user.role === "admin";
  const status = workflow.includes(params.status as WorkflowStatus) ? (params.status as WorkflowStatus) : undefined;
  const service = serviceKeys.includes(params.service as (typeof serviceKeys)[number]) ? params.service : undefined;
  const q = (params.q ?? "").trim().slice(0, 80);
  const escaped = escapeLike(q);
  const searchCond = q
    ? or(
        ilike(inquiries.reference, `%${escaped}%`),
        ilike(inquiries.name, `%${escaped}%`),
        ilike(inquiries.company, `%${escaped}%`),
        ilike(inquiries.message, `%${escaped}%`),
      )
    : undefined;

  const where = and(
    admin ? undefined : eq(inquiries.userId, session.user.id),
    status ? eq(inquiries.status, status) : undefined,
    service ? eq(inquiries.service, service) : undefined,
    searchCond,
  );

  const [n] = await db.select({ total: count() }).from(inquiries).where(where);
  const page = Math.min(
    Math.max(1, Math.ceil(n.total / 10)),
    Math.max(1, Number.parseInt(params.page || "1", 10) || 1),
  );

  const [rows, grouped, appCountRow] = await Promise.all([
    db
      .select({
        id: inquiries.id,
        name: inquiries.name,
        email: inquiries.email,
        company: inquiries.company,
        service: inquiries.service,
        reference: inquiries.reference,
        status: inquiries.status,
        priority: inquiries.priority,
        createdAt: inquiries.createdAt,
        message: inquiries.message,
      })
      .from(inquiries)
      .where(where)
      .orderBy(desc(inquiries.createdAt))
      .limit(10)
      .offset((page - 1) * 10),
    admin
      ? db.select({ status: inquiries.status, total: count() }).from(inquiries).groupBy(inquiries.status)
      : Promise.resolve([]),
    admin ? db.select({ total: count() }).from(applications) : Promise.resolve([{ total: 0 }]),
  ]);

  const counts = Object.fromEntries(grouped.map((g) => [g.status, g.total]));

  return (
    <Dashboard
      name={session.user.name || "کاربر اونیکس"}
      admin={admin}
      records={rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))}
      status={status || ""}
      service={service || ""}
      query={q}
      page={page}
      total={n.total}
      counts={counts}
      applicationTotal={appCountRow[0]?.total ?? 0}
    />
  );
}
