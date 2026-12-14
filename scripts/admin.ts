import "dotenv/config";
import { and, count, eq, sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { users } from "@/db/schema";
import { emailSchema } from "@/lib/validation";
import { recordAudit } from "@/lib/audit";

// Operator-only CLI. Verify ownership of the account out-of-band before promotion.
async function main() {
  const [action, rawEmail] = process.argv.slice(2);
  if (action !== "grant" && action !== "revoke") {
    throw new Error("Usage: npx tsx scripts/admin.ts grant|revoke VERIFIED_EMAIL");
  }
  const email = emailSchema.parse(rawEmail);
  const nextRole = action === "grant" ? "admin" : "member";

  await db.transaction(async (tx) => {
    const [target] = await tx
      .select({ id: users.id, role: users.role, status: users.status })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (!target) throw new Error("Register the account first, then verify its ownership.");

    if (target.role === "admin" && nextRole === "member" && target.status === "active") {
      const [{ total }] = await tx
        .select({ total: count() })
        .from(users)
        .where(and(eq(users.role, "admin"), eq(users.status, "active")));
      if (total <= 1) throw new Error("Cannot revoke the last active admin account.");
    }

    await tx
      .update(users)
      .set({ role: nextRole, sessionVersion: sql`${users.sessionVersion} + 1`, updatedAt: new Date() })
      .where(eq(users.id, target.id));

    await recordAudit(
      {
        actorEmail: "cli-operator",
        action: "user.role_changed",
        targetType: "user",
        targetId: target.id,
        metadata: { from: target.role, to: nextRole, via: "cli" },
      },
      tx,
    );
  });

  console.log(`Role updated to '${nextRole}'. Existing sessions for this account have been revoked.`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : "Operation failed");
    process.exitCode = 1;
  })
  .finally(() => pool.end());
