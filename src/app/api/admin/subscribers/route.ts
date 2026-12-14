import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { requireApiAdmin } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { ApiError, apiFailure, json, limit, readJson } from "@/lib/security";
import { emailSchema } from "@/lib/validation";

export async function DELETE(req: Request) {
  try {
    const session = await requireApiAdmin();
    await limit("admin-subscriber-delete", session.user.id, 40, 15);
    const { email } = z.object({ email: emailSchema }).parse(await readJson(req));
    const [deleted] = await db
      .delete(subscribers)
      .where(eq(subscribers.email, email))
      .returning({ email: subscribers.email });
    if (!deleted) throw new ApiError(404, "مشترک موردنظر پیدا نشد.", "NOT_FOUND");
    await recordAudit({
      actorId: session.user.id,
      actorEmail: session.user.email,
      action: "subscriber.deleted",
      targetType: "subscriber",
      targetId: deleted.email,
      req,
    });
    return json({ ok: true });
  } catch (error) {
    return apiFailure(error);
  }
}
