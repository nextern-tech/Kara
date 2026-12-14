import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { logger } from "./logger";

// Resolution order for the server-only signing secret:
// 1. Explicit AUTH_SECRET (required whenever APP_ORIGIN or REQUIRE_AUTH_SECRET=1 is set).
// 2. Cryptographically random secret persisted to a 0600 local file so ephemeral previews
//    survive restarts without ever deriving keys from a predictable DATABASE_URL.
// 3. Ephemeral in-memory random secret if the filesystem is read-only.
const cache = globalThis as typeof globalThis & { __onyxRuntimeSecret?: string; __onyxSecretWarned?: boolean };
const SECRET_FILE = path.join(process.cwd(), ".onyx-runtime-secret");

export function appSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) {
    if (configured.length < 32 && !cache.__onyxSecretWarned) {
      cache.__onyxSecretWarned = true;
      logger.warn("security.weak_auth_secret", { length: configured.length });
    }
    return configured;
  }

  if (process.env.REQUIRE_AUTH_SECRET === "1" || Boolean(process.env.APP_ORIGIN?.trim())) {
    throw new Error("AUTH_SECRET is required in production deployments (set a random 32+ character value).");
  }

  if (cache.__onyxRuntimeSecret) return cache.__onyxRuntimeSecret;

  let secret = "";
  try {
    if (existsSync(SECRET_FILE)) {
      const existing = readFileSync(SECRET_FILE, "utf8").trim();
      if (existing.length >= 32) secret = existing;
    }
    if (!secret) {
      const candidate = randomBytes(48).toString("base64url");
      try {
        // Exclusive create prevents concurrent workers from overwriting each other's secret.
        writeFileSync(SECRET_FILE, candidate + "\n", { mode: 0o600, flag: "wx" });
        secret = candidate;
      } catch {
        const existing = existsSync(SECRET_FILE) ? readFileSync(SECRET_FILE, "utf8").trim() : "";
        secret = existing.length >= 32 ? existing : candidate;
      }
    }
  } catch {
    secret = randomBytes(48).toString("base64url");
  }

  if (!cache.__onyxSecretWarned && process.env.NEXT_PHASE !== "phase-production-build") {
    cache.__onyxSecretWarned = true;
    logger.warn("security.ephemeral_auth_secret", {
      note: "AUTH_SECRET is unset; using a generated local runtime secret. Set AUTH_SECRET for production.",
    });
  }
  cache.__onyxRuntimeSecret = secret;
  return secret;
}
