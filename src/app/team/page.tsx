import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { team } from "@/lib/content";
import { Kicker } from "@/components/brand";
import { Breadcrumb, CTASection } from "@/components/sections";

export const metadata: Metadata = {
  title: "ساختار تیم و نقش‌ها",
  description: "واحدهای تخصصی و نقش‌هایی که در پروژه‌های اونیکس کنار هم قرار می‌گیرند.",
};

export default function TeamPage() {
  return (
    <>
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="ساختار تیم" parent={{ title: "درباره اونیکس", href: "/about" }} />
          <Kicker>سازماندهی مهندسی</Kicker>
          <h1>
            ساختار <em>تیم</em> اونیکس
          </h1>
          <p>
            تیم هر پروژه متناسب با محدوده و تخصص موردنیاز از واحدهای زیر تشکیل می‌شود. معرفی اعضای اختصاص‌یافته در
            پیشنهاد فنی و پس از امضای توافق محرمانگی ارائه می‌گردد.
          </p>
          <span className="intro-index mono" dir="ltr">
            PRACTICES / {String(team.length).padStart(2, "0")}
          </span>
        </div>
      </section>
      <section className="shell listing-section">
        <div className="team-grid">
          {team.map((m, i) => (
            <article className="team-card" key={m.code}>
              <span className="team-avatar mono" aria-hidden="true" dir="ltr">
                {m.code}
              </span>
              <span className="mono" dir="ltr">
                UNIT / {String(i + 1).padStart(2, "0")}
              </span>
              <h2>{m.name}</h2>
              <strong>{m.role}</strong>
              <p>{m.bio}</p>
              <div className="tags" dir="ltr">
                {m.focus.map((f) => (
                  <span key={f}>{f}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
        <Link className="section-link back-link mt-8" href="/careers">
          مشاهده فرصت‌های همکاری
          <ArrowLeft size={15} />
        </Link>
      </section>
      <CTASection />
    </>
  );
}
