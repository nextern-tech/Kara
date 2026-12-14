import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { auth } from "@/auth";
import { ConsultationForm } from "@/components/consultation-form";
import { Kicker } from "@/components/brand";
import { Breadcrumb } from "@/components/sections";
import { services } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "درخواست مشاوره",
  description: "ثبت درخواست مشاوره و شروع همکاری با تیم مهندسی اونیکس.",
};

export default async function ConsultationPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; summary?: string }>;
}) {
  const [{ service, summary }, session] = await Promise.all([searchParams, auth()]);
  const selected = services.some((s) => s.id === service) ? service! : "";
  const initialMessage = typeof summary === "string" ? summary.trim().slice(0, 400) : "";

  return (
    <>
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="درخواست مشاوره" />
          <Kicker>شروع همکاری</Kicker>
          <h1>
            یک <em>گفت‌وگوی</em> تازه
          </h1>
          <p>از مسئله یا نیاز سازمان‌تان بگویید؛ بدون تعهد اولیه، مسیر اجرا را بررسی می‌کنیم.</p>
        </div>
      </section>
      <section className="shell form-page form-split">
        <div className="form-card">
          <ConsultationForm
            selected={selected}
            initialMessage={initialMessage}
            defaultName={session?.user?.name ?? ""}
            defaultEmail={session?.user?.email ?? ""}
          />
        </div>
        <aside className="detail-aside">
          <h3>پس از ثبت درخواست</h3>
          <ul className="feature-list">
            {[
              "درخواست شما با کد پیگیری اختصاصی در سامانه ثبت می‌شود.",
              "تیم حوزه مربوط، نیاز و محدودیت‌ها را بررسی می‌کند.",
              "برای جلسه شناخت و شفاف‌سازی محدوده هماهنگ می‌شود.",
              "پیشنهاد فنی، مراحل اجرا و برآورد ارائه خواهد شد.",
            ].map((t) => (
              <li key={t}>
                <CheckCircle2 size={15} />
                {t}
              </li>
            ))}
          </ul>
        </aside>
      </section>
    </>
  );
}
