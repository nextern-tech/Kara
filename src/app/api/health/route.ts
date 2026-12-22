import { timingSafeEqual } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { emailEnabled } from "@/lib/mail";

export const dynamic = "force-dynamic";

// Detailed checks are only exposed to callers presenting HEALTH_TOKEN.
// Without it, the endpoint reveals readiness but no infrastructure detail.
function detailsAuthorized(req: Request): boolean {
  const expected = process.env.HEALTH_TOKEN?.trim();
  if (!expected) return false;
  const [scheme, token] = (req.headers.get("authorization") || "").split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return false;
  const actual = Buffer.from(token);
  const wanted = Buffer.from(expected);
  return actual.length === wanted.length && timingSafeEqual(actual, wanted);
}

function respond(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(req: Request) {
  const detailed = detailsAuthorized(req);
  const started = Date.now();
  try {
    const result = await db.execute(sql`SELECT to_regclass('public.kara_users') IS NOT NULL AS ready`);
    const ready = Boolean((result.rows[0] as { ready?: unknown } | undefined)?.ready);
    if (!ready) {
      return respond(
        detailed
          ? { ok: false, status: "degraded", checks: { database: "up", schema: "pending" } }
          : { ok: false, status: "degraded" },
        503,
      );
    }
    return respond(
      detailed
        ? {
            ok: true,
            status: "healthy",
            timestamp: new Date().toISOString(),
            latencyMs: Date.now() - started,
            checks: {
              database: "up",
              schema: "ready",
              mail: emailEnabled() ? "configured" : "disabled",
            },
          }
        : { ok: true, status: "healthy" },
      200,
    );
  } catch {
    return respond(detailed ? { ok: false, status: "unhealthy", checks: { database: "down" } } : { ok: false, status: "unhealthy" }, 503);
  }
}
