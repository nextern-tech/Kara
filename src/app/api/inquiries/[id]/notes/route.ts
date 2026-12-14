import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { inquiries, inquiryNotes } from "@/db/schema";
import { requireApiSession } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { ApiError, apiFailure, json, limit, readJson } from "@/lib/security";
import { inquiryNoteSchema } from "@/lib/validation";
import { sendMail } from "@/lib/mail";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireApiSession();
    const id = z.uuid().parse((await params).id);
    const input = inquiryNoteSchema.parse(await readJson(req));
    await limit("inquiry-note", session.user.id, 30, 15);

    const [inquiry] = await db
      .select({
        id: inquiries.id,
        userId: inquiries.userId,
        email: inquiries.email,
        reference: inquiries.reference,
        status: inquiries.status,
      })
      .from(inquiries)
      .where(eq(inquiries.id, id))
      .limit(1);

    const admin = session.user.role === "admin";
    if (!inquiry || (!admin && inquiry.userId !== session.user.id)) {
      throw new ApiError(404, "درخواست پیدا نشد.", "NOT_FOUND");
    }

    if (!admin && (inquiry.status === "completed" || inquiry.status === "cancelled")) {
      throw new ApiError(422, "این درخواست بسته شده است و امکان ارسال پیام جدید وجود ندارد.", "INQUIRY_CLOSED");
    }

    // Only admins can mark notes as internal; members always create public notes.
    const internal = admin ? input.internal : false;

    const created = await db.transaction(async (tx) => {
      const [note] = await tx
        .insert(inquiryNotes)
        .values({
          inquiryId: inquiry.id,
          authorId: session.user.id,
          authorName: session.user.name || (admin ? "تیم اونیکس" : "کاربر"),
          authorRole: admin ? "admin" : "member",
          body: input.body,
          internal,
        })
        .returning({
          id: inquiryNotes.id,
          authorName: inquiryNotes.authorName,
          authorRole: inquiryNotes.authorRole,
          body: inquiryNotes.body,
          internal: inquiryNotes.internal,
          createdAt: inquiryNotes.createdAt,
        });

      await tx.update(inquiries).set({ updatedAt: new Date() }).where(eq(inquiries.id, inquiry.id));

      await recordAudit(
        {
          actorId: session.user.id,
          actorEmail: session.user.email,
          action: "inquiry.note_added",
          targetType: "inquiry",
          targetId: inquiry.id,
          metadata: { reference: inquiry.reference, internal },
          req,
        },
        tx,
      );
      return note;
    });

    if (admin && !internal) {
      const detailUrl = process.env.APP_ORIGIN?.trim()
        ? `\n\nمشاهده در پنل: ${new URL(`/account/inquiries/${inquiry.id}`, process.env.APP_ORIGIN).href}`
        : "";
      await sendMail(
        inquiry.email,
        `اونیکس | پاسخ تازه درباره درخواست ${inquiry.reference}`,
        `پاسخ تازه‌ای برای درخواست ${inquiry.reference} ثبت شد.\nبرای حفظ محرمانگی، متن کامل پیام در پنل کاربری شما در دسترس است.${detailUrl}`,
        `note-${created.id}`,
      );
    }

    return json({ note: { ...created, createdAt: created.createdAt.toISOString() } }, 201);
  } catch (error) {
    return apiFailure(error);
  }
}
