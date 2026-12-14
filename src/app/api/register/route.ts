import { db } from "@/db";
import { users } from "@/db/schema";
import { registerSchema } from "@/lib/validation";
import { ApiError, apiFailure, hashPassword, json, preflight, readJson } from "@/lib/security";
import { recordAudit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    await preflight(req, "registration", 10, 60);
    const input = registerSchema.parse(await readJson(req));
    // Honeypot: silently succeed without creating an account.
    if (input.website) return json({ ok: true }, 201);
    const passwordHash = await hashPassword(input.password);
    const [created] = await db
      .insert(users)
      .values({ name: input.name, email: input.email, passwordHash })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id, email: users.email });

    if (!created) {
      throw new ApiError(
        409,
        "ساخت حساب با این ایمیل ممکن نیست. ورود یا بازیابی گذرواژه را امتحان کنید.",
        "EMAIL_TAKEN",
      );
    }

    await recordAudit({
      actorId: created.id,
      actorEmail: created.email,
      action: "auth.register",
      targetType: "user",
      targetId: created.id,
      req,
    });

    return json({ ok: true }, 201);
  } catch (error) {
    return apiFailure(error);
  }
}
