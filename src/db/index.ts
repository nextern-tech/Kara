import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Neon supports the standard PostgreSQL wire protocol; prefer its pooled TLS endpoint in production.
const connectionString = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");

const parsedMax = Number.parseInt(process.env.DB_POOL_MAX || "8", 10);
const max = Number.isFinite(parsedMax) ? Math.min(30, Math.max(1, parsedMax)) : 8;

const isRemoteTls =
  /neon\.tech/i.test(connectionString) ||
  /[?&]sslmode=(require|verify-ca|verify-full)/i.test(connectionString) ||
  process.env.DB_SSL === "true";

const cache = globalThis as typeof globalThis & { onyxPool?: Pool };

function createPool() {
  const instance = new Pool({
    connectionString,
    max,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 8_000,
    statement_timeout: 15_000,
    query_timeout: 15_000,
    application_name: "onyx-web",
    ...(isRemoteTls ? { ssl: { rejectUnauthorized: true } } : {}),
  });
  // Prevent unhandled 'error' events on idle clients from terminating the process.
  instance.on("error", (err) => {
    console.error(JSON.stringify({ level: "error", event: "db.pool_error", name: err.name }));
  });
  return instance;
}

export const pool = cache.onyxPool ?? createPool();
if (process.env.NODE_ENV !== "production") cache.onyxPool = pool;

export const db = drizzle(pool, { schema });
