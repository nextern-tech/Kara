import { z } from "zod";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { emailSchema } from "@/lib/validation";
import { apiFailure, json, preflight, readJson } from "@/lib/security";

const schema = z.object({
  email: emailSchema,
  website: z.string().max(200).optional().default(""),
});

export async function POST(req: Request) {
  try {
    await preflight(req, "newsletter", 10, 60);
    const { email, website } = schema.parse(await readJson(req));
    if (website) return json({ ok: true, message: "عضویت شما در خبرنامه اونیکس ثبت شد." });
    // Re-activate cleanly if previously unsubscribed; never disclose prior membership.
    await db
      .insert(subscribers)
      .values({ email, status: "active", unsubscribedAt: null })
      .onConflictDoUpdate({
        target: subscribers.email,
        set: { status: "active", unsubscribedAt: null },
      });

    return json({ ok: true, message: "عضویت شما در خبرنامه اونیکس ثبت شد." });
  } catch (error) {
    return apiFailure(error);
  }
}
