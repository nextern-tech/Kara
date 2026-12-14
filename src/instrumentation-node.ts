import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./db";
import { logger } from "./lib/logger";

// Fixed 64-bit advisory lock key so concurrent replicas never race on schema migrations.
const MIGRATION_LOCK_KEY = 738492015;

export async function runMigrations() {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_KEY]);
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    logger.info("db.migrations_ready");
  } catch (error) {
    logger.error("db.migration_failed", {
      error: error instanceof Error ? error.message : "unknown",
    });
    // Fail fast: never serve production traffic against a stale/partial schema.
    // Operators who run migrations out-of-band can set SKIP_AUTO_MIGRATE=1.
    throw error;
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK_KEY]).catch(() => undefined);
    client.release();
  }
}
