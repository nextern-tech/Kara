import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { loginSchema } from "@/lib/validation";
import { limit, limitIp, verifyPassword } from "@/lib/security";
import { appSecret } from "@/lib/secret";
import { recordAudit } from "@/lib/audit";

const MAX_FAILED_ATTEMPTS = 8;
const LOCKOUT_MINUTES = 15;

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: appSecret(),
  session: { strategy: "jwt", maxAge: 60 * 60 * 12, updateAge: 60 * 15 },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Credentials({
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(input, req) {
        const parsed = loginSchema.safeParse(input);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        try {
          await Promise.all([limitIp(req, "sign-in-ip", 45), limit("sign-in-email", email, 12)]);
        } catch {
          return null;
        }

        const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
        const now = new Date();
        const isLocked = Boolean(user?.lockedUntil && user.lockedUntil > now);
        const isSuspended = user?.status === "suspended";

        // Always execute scrypt to keep response timing uniform across valid/invalid/locked accounts.
        const passwordOk = await verifyPassword(password, user?.passwordHash);

        if (!user || isSuspended || isLocked || !passwordOk) {
          if (user && !isSuspended && !isLocked && !passwordOk) {
            const nextCount = user.failedLoginCount + 1;
            const lock = nextCount >= MAX_FAILED_ATTEMPTS;
            await db
              .update(users)
              .set({
                failedLoginCount: sql`${users.failedLoginCount} + 1`,
                lockedUntil: lock ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000) : user.lockedUntil,
                updatedAt: now,
              })
              .where(eq(users.id, user.id));
            if (lock) {
              await recordAudit({
                actorId: user.id,
                actorEmail: user.email,
                action: "auth.login_locked",
                targetType: "auth",
                targetId: user.id,
                metadata: { minutes: LOCKOUT_MINUTES },
                req,
              });
            }
          }
          return null;
        }

        await db
          .update(users)
          .set({ failedLoginCount: 0, lockedUntil: null, lastLoginAt: now, updatedAt: now })
          .where(eq(users.id, user.id));

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.name = user.name;
        token.role = user.role;
        token.sessionVersion = user.sessionVersion;
      } else if (token.sub) {
        // Re-validate session version, role, status, and fresh display name from PostgreSQL.
        const [record] = await db
          .select({
            name: users.name,
            role: users.role,
            status: users.status,
            version: users.sessionVersion,
          })
          .from(users)
          .where(eq(users.id, token.sub))
          .limit(1);
        if (!record || record.status !== "active" || record.version !== token.sessionVersion) return null;
        token.name = record.name;
        token.role = record.role;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      if (typeof token.name === "string") session.user.name = token.name;
      session.user.role = token.role === "admin" ? "admin" : "member";
      return session;
    },
  },
});
