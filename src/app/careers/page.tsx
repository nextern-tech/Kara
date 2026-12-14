import type { Metadata } from "next";
import { hiringSteps, jobs } from "@/lib/content";
import { Breadcrumb } from "@/components/sections";
import { Kicker } from "@/components/brand";
import { CareerExplorer } from "@/components/career-explorer";

export const metadata: Metadata = { title: "فرصت‌های شغلی", description: "به تیم مهندسی و فناوری اونیکس بپیوندید." };

const perks = [
  { t: "فرهنگ مهندسی مستند", d: "بازبینی کد سازنده، ثبت تصمیم‌های معماری و تمرکز بر کیفیت به‌جای شتاب‌زدگی." },
  { t: "همکاری منعطف", d: "امکان همکاری هیبریدی یا دورکاری و هماهنگی ساعات کاری متناسب با نقش و پروژه." },
  { t: "مسائل فنی واقعی", d: "مشارکت در طراحی و اجرای سامانه‌های زیرساخت، نرم‌افزار و داده با مالکیت روشن." },
];

export default function CareersPage() {
  return (
    <>
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="فرصت‌های شغلی" />
          <Kicker>به تیم ما بپیوندید</Kicker>
          <h1>
            آینده را <em>با هم</em> بسازیم.
          </h1>
          <p>به دنبال مهندسان و متخصصانی هستیم که به کیفیت، یادگیری و کار تیمی اهمیت می‌دهند.</p>
          <span className="intro-index mono" dir="ltr">
            CAREERS / OPEN {jobs.length}
          </span>
        </div>
      </section>

      <section className="shell section-space">
        <div className="about-values">
          {perks.map((p, i) => (
            <article className="value-card" key={p.t}>
              <span className="mono" dir="ltr">
                PERK / 0{i + 1}
              </span>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="shell listing-section">
        <div className="section-heading">
          <div>
            <Kicker>موقعیت‌های باز</Kicker>
            <h2>فرصت‌های همکاری در تیم</h2>
          </div>
        </div>
        <CareerExplorer />
      </section>

      <section className="process-section section-space hiring-section">
        <div className="shell">
          <div className="section-heading">
            <div>
              <Kicker>مسیر جذب</Kicker>
              <h2>چهار مرحله تا شروع همکاری</h2>
            </div>
            <span className="section-code mono" dir="ltr">
              HIRING PROCESS / 04
            </span>
          </div>
          <div className="process-grid">
            {hiringSteps.map((s) => (
              <div className="process-step" key={s.step}>
                <div className="step-marker">
                  <span>{s.step}</span>
                  <i />
                </div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
