import { createHash, createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { lt, sql } from "drizzle-orm";
import { ZodError } from "zod";
import { db } from "@/db";
import { rateLimits, resetTokens } from "@/db/schema";
import { appSecret } from "./secret";
import { logger } from "./logger";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
    public retryAfter?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const digest = (s: string) => createHash("sha256").update(s).digest("hex");

export const hmacToken = (purpose: string, value: string) =>
  createHmac("sha256", appSecret()).update(`${purpose}:${value}`).digest("base64url");

export function verifyHmacToken(purpose: string, value: string, token: string): boolean {
  const expected = Buffer.from(hmacToken(purpose, value));
  const actual = Buffer.from(token);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const SCRYPT_OPTS = { N: 32768, r: 8, p: 1, maxmem: 67_108_864 } as const;
const DUMMY_SALT = "0".repeat(48);
const DUMMY_HASH = "0".repeat(128);

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, SCRYPT_OPTS, (error, key) => (error ? reject(error) : resolve(key))),
  );

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(24).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored?: string | null): Promise<boolean> {
  const parts = typeof stored === "string" ? stored.split(":") : [];
  const validFormat = parts.length === 2 && /^[a-f0-9]{16,128}$/i.test(parts[0]) && /^[a-f0-9]{128}$/i.test(parts[1]);
  const salt = validFormat ? parts[0] : DUMMY_SALT;
  const value = validFormat ? parts[1] : DUMMY_HASH;
  const key = await derive(password, salt);
  const expected = Buffer.from(value, "hex");
  return expected.length === key.length && timingSafeEqual(expected, key) && validFormat;
}

export function hashIp(ip: string): string {
  return digest(`${appSecret()}:ip:${ip}`);
}

export async function limit(scope: string, identity: string, max: number, minutes = 15): Promise<void> {
  const key = digest(`${appSecret()}:${scope}:${identity}`);
  const windowMs = minutes * 60_000;
  const expiresAt = new Date(Date.now() + windowMs);
  const [row] = await db
    .insert(rateLimits)
    .values({ key, hits: 1, expiresAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        hits: sql`case when ${rateLimits.expiresAt} <= now() then 1 else ${rateLimits.hits} + 1 end`,
        expiresAt: sql`case when ${rateLimits.expiresAt} <= now() then ${expiresAt.toISOString()}::timestamptz else ${rateLimits.expiresAt} end`,
      },
    })
    .returning({ hits: rateLimits.hits, expiresAt: rateLimits.expiresAt });

  if (row.hits > max) {
    const retryAfter = Math.max(1, Math.ceil((row.expiresAt.getTime() - Date.now()) / 1000));
    throw new ApiError(
      429,
      "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.",
      "RATE_LIMITED",
      retryAfter,
    );
  }

  // Opportunistic, non-blocking cleanup of expired rate-limit windows and reset tokens.
  if (Math.random() < 0.02) {
    const now = new Date();
    void Promise.all([
      db.delete(rateLimits).where(lt(rateLimits.expiresAt, now)),
      db.delete(resetTokens).where(lt(resetTokens.expiresAt, now)),
    ]).catch((err) => logger.warn("security.cleanup_failed", { name: err instanceof Error ? err.name : "unknown" }));
  }
}

// Forwarded IP headers are client-controlled unless a trusted proxy overwrites them.
// Default (unset / "none") is the secure untrusted mode: no IP-based limiting.
const TRUSTED_PROXY = (process.env.TRUSTED_PROXY || "none").trim().toLowerCase();

let warnedUntrustedIp = false;
function warnUntrustedIpOnce() {
  if (warnedUntrustedIp) return;
  warnedUntrustedIp = true;
  logger.warn("security.ip_limit_disabled", {
    reason: "TRUSTED_PROXY is not set to a trusted proxy; forwarded IP headers are ignored.",
  });
}

function normalizeIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let value = raw.trim();
  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    if (end > 0) value = value.slice(1, end);
  }
  const zone = value.indexOf("%");
  if (zone > 0) value = value.slice(0, zone);
  return isIP(value) ? value.toLowerCase() : null;
}

/**
 * Resolve the client IP only from a validated trusted-proxy header.
 * - TRUSTED_PROXY=vercel: the canonical Vercel `x-real-ip` header only (no fallback).
 * - anything else: return null and skip IP-based limiting (secure untrusted default).
 */
export function clientIp(req: Request): string | null {
  if (TRUSTED_PROXY !== "vercel") {
    warnUntrustedIpOnce();
    return null;
  }
  return normalizeIp(req.headers.get("x-real-ip"));
}

export async function limitIp(req: Request, scope: string, max: number, minutes = 15): Promise<void> {
  const ip = clientIp(req);
  if (!ip) {
    warnUntrustedIpOnce();
    return;
  }
  await limit(scope, ip, max, minutes);
}

/** Cheap origin check + trusted-IP throttle, applied before reading/parsing the body. */
export async function preflight(req: Request, scope: string, max: number, minutes = 15): Promise<void> {
  assertSameOrigin(req);
  await limitIp(req, scope, max, minutes);
}

function safeHost(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

export function assertSameOrigin(req: Request): void {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    throw new ApiError(403, "درخواست بین‌دامنه‌ای مجاز نیست.", "CSRF_REJECTED");
  }
  const origin = req.headers.get("origin");
  if (!origin) return;
  if (origin === "null") {
    throw new ApiError(403, "مبدأ درخواست معتبر نیست.", "INVALID_ORIGIN");
  }
  const originHost = safeHost(origin);
  if (!originHost) {
    throw new ApiError(403, "مبدأ درخواست معتبر نیست.", "INVALID_ORIGIN");
  }
  const allowed = new Set<string>();
  const reqHost = safeHost(req.url);
  if (reqHost) allowed.add(reqHost);
  const hostHeader = req.headers.get("host")?.trim().toLowerCase();
  if (hostHeader) allowed.add(hostHeader);
  const fwdHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase();
  if (fwdHost) allowed.add(fwdHost);
  const appHost = safeHost(process.env.APP_ORIGIN);
  if (appHost) allowed.add(appHost);

  if (!allowed.has(originHost)) {
    throw new ApiError(403, "مبدأ درخواست معتبر نیست.", "INVALID_ORIGIN");
  }
}

const MAX_JSON_BYTES = 24_576;

export async function readJson(req: Request): Promise<unknown> {
  assertSameOrigin(req);
  const mediaType = req.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") {
    throw new ApiError(415, "قالب درخواست باید application/json باشد.", "UNSUPPORTED_MEDIA_TYPE");
  }
  const declared = Number(req.headers.get("content-length") || 0);
  if (Number.isFinite(declared) && declared > MAX_JSON_BYTES) {
    throw new ApiError(413, "حجم درخواست بیش از حد مجاز است.", "PAYLOAD_TOO_LARGE");
  }
  const reader = req.body?.getReader();
  if (!reader) throw new ApiError(400, "بدنه درخواست خالی است.", "EMPTY_BODY");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_JSON_BYTES) {
      await reader.cancel();
      throw new ApiError(413, "حجم درخواست بیش از حد مجاز است.", "PAYLOAD_TOO_LARGE");
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new ApiError(400, "ساختار JSON درخواست معتبر نیست.", "INVALID_JSON");
  }
}

export function json(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      ...extraHeaders,
    },
  });
}

function pgCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const direct = (error as { code?: unknown }).code;
  if (typeof direct === "string") return direct;
  const cause = (error as { cause?: unknown }).cause;
  if (cause && typeof cause === "object") {
    const nested = (cause as { code?: unknown }).code;
    if (typeof nested === "string") return nested;
  }
  return undefined;
}

export function apiFailure(error: unknown) {
  const requestId = randomUUID();
  const baseHeaders = { "X-Request-Id": requestId };

  if (error instanceof ZodError) {
    return json(
      { error: error.issues[0]?.message || "اطلاعات ورودی معتبر نیست.", code: "VALIDATION_ERROR", requestId },
      422,
      baseHeaders,
    );
  }
  if (error instanceof ApiError) {
    const headers = error.retryAfter ? { ...baseHeaders, "Retry-After": String(error.retryAfter) } : baseHeaders;
    return json({ error: error.message, code: error.code || "API_ERROR", requestId }, error.status, headers);
  }

  const code = pgCode(error);
  if (code === "22P02")
    return json({ error: "شناسه یا مقدار ورودی نامعتبر است.", code: "BAD_INPUT", requestId }, 400, baseHeaders);
  if (code === "23505")
    return json({ error: "این رکورد قبلاً ثبت شده است.", code: "CONFLICT", requestId }, 409, baseHeaders);
  if (code === "23503")
    return json({ error: "مرجع انتخاب‌شده معتبر نیست.", code: "INVALID_REF", requestId }, 400, baseHeaders);

  logger.error("api.unhandled_error", {
    requestId,
    name: error instanceof Error ? error.name : "UnknownError",
    pgCode: code,
  });
  return json(
    { error: "سرویس موقتاً در دسترس نیست. لطفاً دوباره تلاش کنید.", code: "SERVICE_UNAVAILABLE", requestId },
    503,
    baseHeaders,
  );
}
