import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { applications, inquiries, subscribers } from "@/db/schema";
import { requireApiAdmin } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { apiFailure, limit } from "@/lib/security";
import { serviceName } from "@/lib/catalog";
import { jobTitle } from "@/lib/content";
import { applicationStatusLabels, priorityLabels, statusLabels } from "@/lib/validation";

// Neutralize CSV formula injection (including leading whitespace) and strip control chars.
function csvCell(raw: unknown): string {
  const s = String(raw ?? "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replace(/\r?\n/g, " ");
  const safe = /^\s*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))];
  return "\uFEFF" + lines.join("\r\n");
}

export async function GET(req: Request) {
  try {
    const session = await requireApiAdmin();
    await limit("admin-export", session.user.id, 20, 15);

    const url = new URL(req.url);
    const kind = z
      .enum(["inquiries", "applications", "subscribers"])
      .parse(url.searchParams.get("type") || "inquiries");

    let csv = "";
    let rowCount = 0;
    let truncated = false;
    let cap = 5000;

    if (kind === "inquiries") {
      const rows = await db
        .select()
        .from(inquiries)
        .orderBy(desc(inquiries.createdAt))
        .limit(cap + 1);
      truncated = rows.length > cap;
      const visible = truncated ? rows.slice(0, cap) : rows;
      rowCount = visible.length;
      csv = toCsv(
        ["کد پیگیری", "حوزه", "وضعیت", "اولویت", "نام", "ایمیل", "سازمان", "تاریخ ثبت", "شرح"],
        visible.map((r) => [
          r.reference,
          serviceName(r.service),
          statusLabels[r.status],
          priorityLabels[r.priority],
          r.name,
          r.email,
          r.company,
          r.createdAt.toISOString(),
          r.message,
        ]),
      );
    } else if (kind === "applications") {
      const rows = await db
        .select()
        .from(applications)
        .orderBy(desc(applications.createdAt))
        .limit(cap + 1);
      truncated = rows.length > cap;
      const visible = truncated ? rows.slice(0, cap) : rows;
      rowCount = visible.length;
      csv = toCsv(
        ["کد درخواست", "موقعیت شغلی", "وضعیت", "نام", "ایمیل", "پیوند", "تاریخ ثبت", "معرفی"],
        visible.map((r) => [
          r.reference,
          jobTitle(r.jobId),
          applicationStatusLabels[r.status],
          r.name,
          r.email,
          r.link,
          r.createdAt.toISOString(),
          r.message,
        ]),
      );
    } else {
      cap = 10000;
      const rows = await db
        .select()
        .from(subscribers)
        .where(eq(subscribers.status, "active"))
        .orderBy(desc(subscribers.createdAt))
        .limit(cap + 1);
      truncated = rows.length > cap;
      const visible = truncated ? rows.slice(0, cap) : rows;
      rowCount = visible.length;
      csv = toCsv(
        ["ایمیل", "وضعیت", "تاریخ عضویت"],
        visible.map((r) => [r.email, "فعال", r.createdAt.toISOString()]),
      );
    }

    await recordAudit({
      actorId: session.user.id,
      actorEmail: session.user.email,
      action: "data.exported",
      targetType: "export",
      targetId: kind,
      metadata: { rows: rowCount, truncated },
      req,
    });

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="onyx-${kind}.csv"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Export-Truncated": String(truncated),
        "X-Export-Rows": String(rowCount),
        "X-Export-Limit": String(cap),
      },
    });
  } catch (error) {
    return apiFailure(error);
  }
}
