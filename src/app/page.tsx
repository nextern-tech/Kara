import Link from "next/link";
import { ArrowLeft, Shapes } from "lucide-react";
import { HeroFigure } from "@/components/hero-figure";
import {
  CTASection,
  CommitmentsSection,
  InsightsTeaser,
  PillarsSection,
  ProcessSection,
  ProjectSection,
  ServiceSection,
  steps,
} from "@/components/sections";
import { engagementModels, faNumber, services } from "@/lib/catalog";
import { siteConfig } from "@/lib/site";

export default function HomePage() {
  // Grounded, data-derived facts about the offering — no unverified vanity counts.
  const facts = [
    { number: faNumber(services.length), label: "حوزه تخصصی مهندسی" },
    { number: faNumber(engagementModels.length), label: "مدل همکاری منعطف" },
    { number: faNumber(steps.length), label: "گام تحویل مستند" },
  ];

  return (
    <>
      <section className="hero">
        <div className="hero-grid-bg" />
        <div className="shell hero-shell">
          <div className="hero-copy">
            <div className="hero-eyebrow">
              <span className="status-dot" />
              {siteConfig.legalName}
            </div>
            <h1>
              مهندسی امروز،
              <br />
              <span>زیرساخت فردا.</span>
            </h1>
            <p className="hero-description">
              از طراحی زیرساخت تا توسعه نرم‌افزار و مهندسی داده، با معماری مستند و
              <br className="wide-break" /> فرایند قابل پیگیری در کنار تیم شما هستیم.
            </p>
            <div className="hero-actions">
              <Link className="button primary" href="#services">
                کشف راهکارهای ما
                <ArrowLeft size={17} />
              </Link>
              <Link className="button secondary" href="/projects">
                <Shapes size={16} />
                معماری‌های مرجع
              </Link>
            </div>
            <div className="hero-stats">
              {facts.map((s) => (
                <div key={s.label}>
                  <strong>{s.number}</strong>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
          </div>
          <HeroFigure />
        </div>
        <div className="hero-footline">
          <i />
          <i />
        </div>
      </section>
      <ServiceSection />
      <ProjectSection />
      <PillarsSection />
      <ProcessSection />
      <CommitmentsSection />
      <InsightsTeaser />
      <CTASection />
    </>
  );
}
