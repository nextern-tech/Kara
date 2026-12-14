import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowUpLeft, Check, ShieldCheck } from "lucide-react";
import { services, projects } from "@/lib/catalog";
import { commitments, insights, pillars } from "@/lib/content";
import { Kicker } from "./brand";
import { TechArt } from "./tech-art";
import { ConsultButton } from "./controls";

export function ServiceCards() {
  return (
    <div className="service-grid">
      {services.map((s) => (
        <Link key={s.id} className="service-card" href={`/services/${s.id}`}>
          <div className="service-cap">
            <TechArt type={s.id} />
            <span className="card-id" dir="ltr">
              S — {s.num}
            </span>
          </div>
          <h3>{s.title}</h3>
          <p>{s.short}</p>
          <div className="service-bottom">
            <span className="mono" dir="ltr">
              {s.en}
            </span>
            <ArrowUpLeft size={16} />
          </div>
        </Link>
      ))}
    </div>
  );
}

export function ServiceSection() {
  return (
    <section id="services" className="services-section section-space">
      <div className="shell">
        <div className="section-heading">
          <div>
            <Kicker>توانمندی‌های ما</Kicker>
            <h2>خدمات و راهکارها</h2>
          </div>
          <Link className="section-link" href="/services">
            همه خدمات
            <ArrowLeft size={15} />
          </Link>
        </div>
        <ServiceCards />
      </div>
    </section>
  );
}

export function ProjectCard({ project: p }: { project: (typeof projects)[number] }) {
  return (
    <Link href={`/projects/${p.id}`} className="project-card">
      <div className="project-image">
        <Image
          src={p.image}
          alt={p.alt}
          width={760}
          height={425}
          sizes="(max-width: 650px) 94vw, (max-width: 1000px) 46vw, 31vw"
        />
        <span className="project-num mono" dir="ltr">
          REF / {p.num}
        </span>
      </div>
      <div className="project-info">
        <div className="project-meta">
          <span>
            <i />
            {p.category}
          </span>
          <span>{p.docType}</span>
        </div>
        <h3>{p.title}</h3>
        <p>{p.description}</p>
        <div className="project-link">
          بررسی معماری
          <ArrowUpLeft size={15} />
        </div>
      </div>
    </Link>
  );
}

export function ProjectSection() {
  return (
    <section id="projects" className="projects-section section-space">
      <div className="shell">
        <div className="section-heading">
          <div>
            <Kicker>الگوهای اجرایی و معماری مرجع</Kicker>
            <h2>راهکارهای نمونه</h2>
          </div>
          <Link className="section-link" href="/projects">
            همه الگوها
            <ArrowLeft size={15} />
          </Link>
        </div>
        <div className="project-grid">
          {projects.slice(0, 3).map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

export const steps = [
  { title: "شناخت و تحلیل", text: "شنیدن نیازها، بررسی محدودیت‌ها و تعریف مسئله‌ای روشن و قابل سنجش." },
  { title: "طراحی راهکار", text: "انتخاب معماری متناسب، ثبت تصمیم‌ها و تدوین نقشه راه و برآورد." },
  { title: "توسعه و اجرا", text: "پیاده‌سازی مرحله‌ای، آزمون خودکار و ارائه نسخه‌های قابل بازبینی." },
  { title: "تحویل و پشتیبانی", text: "مستندسازی کامل، انتقال دانش به تیم شما و پشتیبانی مطابق قرارداد." },
];

export function ProcessSection() {
  return (
    <section className="process-section section-space">
      <div className="shell">
        <div className="section-heading">
          <div>
            <Kicker>مسیر همکاری</Kicker>
            <h2>چهار گام، یک مسیر روشن</h2>
          </div>
          <span className="section-code mono" dir="ltr">
            OUR PROCESS / 0{steps.length}
          </span>
        </div>
        <div className="process-grid">
          {steps.map((s, i) => (
            <div className="process-step" key={s.title}>
              <div className="step-marker">
                <span dir="ltr">0{i + 1}</span>
                <i />
              </div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CTASection() {
  return (
    <section className="cta-section">
      <div className="shell cta-inner">
        <div>
          <span className="cta-kicker">
            <i />
            یک گفت‌وگو، آغاز یک راهکار
          </span>
          <h2>آماده‌ی بررسی قدم بعدی هستید؟</h2>
          <p>نیاز فنی یا مسئله سازمان خود را ثبت کنید تا پس از بررسی، مسیر واقع‌بینانه اجرا را پیشنهاد دهیم.</p>
        </div>
        <ConsultButton className="button white-button">شروع همکاری</ConsultButton>
        <div className="cta-lines" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    </section>
  );
}

export function PillarsSection() {
  return (
    <section className="section-space pillars-section">
      <div className="shell">
        <div className="section-heading">
          <div>
            <Kicker>استاندارد مهندسی</Kicker>
            <h2>اصول کاری ما در هر پروژه</h2>
          </div>
          <span className="section-code mono" dir="ltr">
            STANDARDS / 0{pillars.length}
          </span>
        </div>
        <div className="pillars-grid">
          {pillars.map((p) => (
            <article key={p.num} className="pillar-card">
              <span className="mono" dir="ltr">
                STD / {p.num}
              </span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CommitmentsSection() {
  return (
    <section className="section-space testimonials-section">
      <div className="shell">
        <div className="section-heading">
          <div>
            <Kicker>چارچوب تحویل و اعتماد</Kicker>
            <h2>تعهدات شفاف، بدون ادعای بی‌اساس</h2>
          </div>
          <Link className="section-link" href="/engagement">
            مدل‌های همکاری
            <ArrowLeft size={15} />
          </Link>
        </div>
        <div className="testimonial-grid">
          {commitments.map((c) => (
            <article key={c.code} className="testimonial-card commitment-card">
              <div className="commitment-top">
                <ShieldCheck size={18} />
                <span className="mono" dir="ltr">
                  {c.code}
                </span>
              </div>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
              <footer>
                <Link href={c.href} className="text-link">
                  {c.linkLabel}
                  <ArrowUpLeft size={14} />
                </Link>
              </footer>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function InsightsTeaser() {
  return (
    <section className="section-space">
      <div className="shell">
        <div className="section-heading">
          <div>
            <Kicker>مستندات و یادداشت‌های فنی</Kicker>
            <h2>راهنماهای مهندسی</h2>
          </div>
          <Link className="section-link" href="/insights">
            همه مقالات
            <ArrowLeft size={15} />
          </Link>
        </div>
        <div className="insight-list">
          {insights.map((a) => (
            <Link key={a.id} href={`/insights/${a.id}`} className="insight-row">
              <span className="mono" dir="ltr">
                {a.num}
              </span>
              <div>
                <small>
                  {a.category} · مطالعه {a.readTime}
                </small>
                <h3>{a.title}</h3>
              </div>
              <ArrowUpLeft size={17} />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Breadcrumb({ current, parent }: { current: string; parent?: { title: string; href: string } }) {
  return (
    <nav className="breadcrumbs" aria-label="مسیر صفحه">
      <Link href="/">صفحه اصلی</Link>
      <span>/</span>
      {parent && (
        <>
          <Link href={parent.href}>{parent.title}</Link>
          <span>/</span>
        </>
      )}
      <span aria-current="page">{current}</span>
    </nav>
  );
}

export function FeatureList({ values }: { values: readonly string[] }) {
  return (
    <ul className="feature-list">
      {values.map((v) => (
        <li key={v}>
          <Check size={15} />
          {v}
        </li>
      ))}
    </ul>
  );
}
