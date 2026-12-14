import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { applicationHistory, applications, inquiries, inquiryHistory } from "@/db/schema";
import { trackingSchema } from "@/lib/validation";
import { ApiError, apiFailure, json, limit, preflight, readJson } from "@/lib/security";

export async function POST(req: Request) {
  try {
    await preflight(req, "tracking-ip", 30);
    const data = trackingSchema.parse(await readJson(req));
    await limit("tracking-email", data.email, 20);

    if (data.reference.startsWith("OXJ-")) {
      const [app] = await db
        .select({
          id: applications.id,
          reference: applications.reference,
          jobId: applications.jobId,
          status: applications.status,
          createdAt: applications.createdAt,
        })
        .from(applications)
        .where(and(eq(applications.reference, data.reference), eq(applications.email, data.email)))
        .limit(1);

      if (!app) throw new ApiError(404, "درخواستی با این ایمیل و کد پیگیری پیدا نشد.", "NOT_FOUND");

      const history = await db
        .select({ status: applicationHistory.status, createdAt: applicationHistory.createdAt })
        .from(applicationHistory)
        .where(eq(applicationHistory.applicationId, app.id))
        .orderBy(asc(applicationHistory.createdAt));

      return json({
        kind: "application",
        reference: app.reference,
        jobId: app.jobId,
        status: app.status,
        createdAt: app.createdAt,
        history: history.length ? history : [{ status: app.status, createdAt: app.createdAt }],
      });
    }

    const [row] = await db
      .select({
        id: inquiries.id,
        reference: inquiries.reference,
        service: inquiries.service,
        status: inquiries.status,
        createdAt: inquiries.createdAt,
      })
      .from(inquiries)
      .where(and(eq(inquiries.reference, data.reference), eq(inquiries.email, data.email)))
      .limit(1);

    if (!row) throw new ApiError(404, "درخواستی با این ایمیل و کد پیگیری پیدا نشد.", "NOT_FOUND");

    const history = await db
      .select({ status: inquiryHistory.status, createdAt: inquiryHistory.createdAt })
      .from(inquiryHistory)
      .where(eq(inquiryHistory.inquiryId, row.id))
      .orderBy(asc(inquiryHistory.createdAt));

    return json({
      kind: "inquiry",
      reference: row.reference,
      service: row.service,
      status: row.status,
      createdAt: row.createdAt,
      history,
    });
  } catch (error) {
    return apiFailure(error);
  }
}
