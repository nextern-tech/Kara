import "dotenv/config";
import { defineConfig } from "drizzle-kit";
const url = process.env.DIRECT_DATABASE_URL || process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;
if (!url) throw new Error("Configure DATABASE_URL before running Drizzle Kit");
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
  strict: true,
  verbose: false,
});
