import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireSession } from "@/lib/admin";
import { Kicker } from "@/components/brand";
import { DeleteAccountForm, PasswordForm, ProfileForm, SessionsForm } from "@/components/settings-forms";
import { faDate, faDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تنظیمات حساب", robots: { index: false } };

export default async function SettingsPage() {
  const session = await requireSession("/account/settings");
  const [user] = await db
    .select({
      name: users.name,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
      lastLoginAt: users.lastLoginAt,
    })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);
  if (!user) redirect("/login");

  return (
    <section className="shell dashboard">
      <div className="dashboard-head">
        <div>
          <Kicker>حساب کاربری</Kicker>
          <h1>تنظیمات حساب</h1>
          <p>
            عضویت از {faDate(user.createdAt)} · نقش: {user.role === "admin" ? "مدیر" : "عضو"}
            {user.lastLoginAt ? ` · آخرین ورود: ${faDateTime(user.lastLoginAt)}` : ""}
          </p>
        </div>
        <Link className="section-link" href="/account">
          بازگشت به پنل
          <ArrowLeft size={15} />
        </Link>
      </div>
      <div className="settings-grid">
        <div className="form-card">
          <h2>اطلاعات پروفایل</h2>
          <ProfileForm name={user.name} email={user.email} />
        </div>
        <div className="form-card">
          <h2>تغییر گذرواژه</h2>
          <PasswordForm />
        </div>
        <div className="form-card">
          <h2>نشست‌های فعال</h2>
          <SessionsForm />
        </div>
        <div className="form-card danger-card">
          <h2>حذف حساب کاربری</h2>
          <DeleteAccountForm />
        </div>
      </div>
    </section>
  );
}
