import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpLeft, Box, Clock3, Cpu } from "lucide-react";
import { projects, services } from "@/lib/catalog";
import { Kicker } from "@/components/brand";
import { Breadcrumb, FeatureList, ProcessSection } from "@/components/sections";
import { TechArt } from "@/components/tech-art";
import { ConsultButton } from "@/components/controls";

export const generateStaticParams = () => services.map((s) => ({ slug: s.id }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = services.find((s) => s.id === slug);
  return { title: s?.title, description: s?.short };
}

export default async function ServiceDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = services.find((s) => s.id === slug);
  if (!s) notFound();
  const relatedProjects = projects.filter((p) => p.service === s.id);

  return (
    <>
      <section className="service-detail-head grid-paper">
        <div className="shell">
          <Breadcrumb current={s.title} parent={{ title: "خدمات", href: "/services" }} />
          <div className="service-detail-top">
            <div>
              <Kicker>خدمات تخصصی اونیکس</Kicker>
              <h1>{s.title}</h1>
              <p>{s.intro}</p>
              <div className="service-cta-row">
                <ConsultButton service={s.id}>مشاوره {s.title}</ConsultButton>
                <Link className="button secondary" href={`/engagement#estimator`}>
                  برآورد زمان و تیم
                </Link>
              </div>
            </div>
            <div className="large-blueprint">
              <TechArt type={s.id} />
              <span className="mono" dir="ltr">
                S—{s.num} / {s.en}
              </span>
            </div>
          </div>
          <div className="kpi-strip">
            {s.metrics.map((m) => (
              <div key={m.label} className="kpi-item">
                <strong dir="ltr">{m.value}</strong>
                <span>{m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="shell detail-columns service-spec">
        <article className="detail-article">
          <Kicker>دامنه خدمات</Kicker>
          <h2>آنچه برای شما انجام می‌دهیم</h2>
          <FeatureList values={s.features} />

          <h2 className="mt-8">نقشه اجرای مراحل</h2>
          <div className="milestone-list">
            {s.milestones.map((ms) => (
              <div key={ms.phase} className="milestone-item">
                <span className="status-tag">{ms.phase}</span>
                <div>
                  <strong>{ms.title}</strong>
                  <p>{ms.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <aside className="detail-aside">
          <h3>
            <Box size={19} />
            خروجی همکاری
          </h3>
          <p>{s.deliverable}</p>
          <div className="delivery-time">
            <Clock3 size={16} />
            بازه معمول اجرا<strong>{s.timeline}</strong>
          </div>
          <small>زمان‌بندی نهایی پس از تحلیل نیازها مشخص می‌شود.</small>

          <h3 className="related-title">
            <Cpu size={17} />
            فناوری‌ها و استانداردها
          </h3>
          <div className="tags" dir="ltr">
            {s.stack.map((tech) => (
              <span key={tech}>{tech}</span>
            ))}
          </div>

          {relatedProjects.length > 0 && (
            <>
              <h3 className="related-title">معماری مرجع مرتبط</h3>
              {relatedProjects.map((p) => (
                <Link key={p.id} href={`/projects/${p.id}`} className="related-link">
                  {p.title}
                  <ArrowUpLeft size={14} />
                </Link>
              ))}
            </>
          )}
        </aside>
      </section>

      <div className="shell">
        <Link href="/services" className="section-link back-link">
          همه حوزه‌های تخصصی
          <ArrowLeft size={15} />
        </Link>
      </div>
      <ProcessSection />
    </>
  );
}
