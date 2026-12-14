export async function register() {
  if (process.env.NEXT_PHASE === "phase-production-build" || process.env.SKIP_AUTO_MIGRATE === "1") return;
  // Node-only code lives in a separate module so the Edge bundle never includes it.
  if (process.env.NEXT_RUNTIME === "nodejs") await (await import("./instrumentation-node")).runMigrations();
}
