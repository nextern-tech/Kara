import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpLeft, Info } from "lucide-react";
import { projects, serviceName } from "@/lib/catalog";
import { Breadcrumb, FeatureList } from "@/components/sections";
import { Kicker } from "@/components/brand";
import { ConsultButton } from "@/components/controls";

export const generateStaticParams = () => projects.map((p) => ({ slug: p.id }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = projects.find((item) => item.id === slug);
  return { title: p?.title, description: p?.description };
}

export default async function ProjectDetails({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = projects.find((item) => item.id === slug);
  if (!p) notFound();
  const others = projects.filter((x) => x.id !== p.id).slice(0, 2);

  return (
    <div className="shell detail-page">
      <Breadcrumb current={p.title} parent={{ title: "پروژه‌ها", href: "/projects" }} />
      <div className="detail-head">
        <div>
          <Kicker>
            {p.docType} / {p.num}
          </Kicker>
          <h1>{p.title}</h1>
          <p>{p.description}</p>
        </div>
        <span className="detail-code mono" dir="ltr">
          {p.en}
          <br />
          REFERENCE — {p.num}
        </span>
      </div>
      <div className="case-cover">
        <Image src={p.image} alt={p.alt} width={1200} height={627} priority />
        <div className="case-cover-tag">
          {p.category} <span>/</span> {p.docType}
        </div>
      </div>

      <div className="case-highlights">
        {p.highlights.map((h) => (
          <div key={h.label} className="case-highlight-cell">
            <strong dir="ltr">{h.value}</strong>
            <span>{h.label}</span>
          </div>
        ))}
      </div>

      <div className="detail-columns">
        <article className="detail-article">
          <Kicker>شرح فنی الگو</Kicker>
          <h2>مسئله رایج</h2>
          <p>{p.challenge}</p>
          <h2>رویکرد طراحی و اجرا</h2>
          <p>{p.solution}</p>
          <h2>خروجی‌های قابل تحویل</h2>
          <FeatureList values={p.deliverables} />
          <div className="case-quote blueprint-note">
            <div className="note-head">
              <Info size={16} />
              <strong>نکته معماری و پیش‌نیاز</strong>
            </div>
            <p>{p.architectureNote}</p>
          </div>
          <div className="tags">
            {p.tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </article>
        <aside className="detail-aside">
          <h3>مشخصات سند</h3>
          <dl>
            <div>
              <dt>نوع سند</dt>
              <dd>{p.docType}</dd>
            </div>
            <div>
              <dt>حوزه کاربرد</dt>
              <dd>{p.domain}</dd>
            </div>
            <div>
              <dt>بازه معمول اجرا</dt>
              <dd>{p.duration}</dd>
            </div>
            <div>
              <dt>خدمت مرتبط</dt>
              <dd>
                <Link href={`/services/${p.service}`}>
                  {serviceName(p.service)}
                  <ArrowUpLeft size={13} />
                </Link>
              </dd>
            </div>
          </dl>
          <h3 className="related-title">پشته و استانداردهای پیشنهادی</h3>
          <div className="tags" dir="ltr">
            {p.stack.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
          <ConsultButton service={p.service} className="button primary full">
            گفت‌وگو درباره پیاده‌سازی
          </ConsultButton>
        </aside>
      </div>

      <section className="related-projects">
        <div className="section-heading">
          <div>
            <Kicker>ادامه مطالعه</Kicker>
            <h2>الگوهای دیگر</h2>
          </div>
          <Link href="/projects" className="section-link">
            همه الگوها
            <ArrowLeft size={15} />
          </Link>
        </div>
        <div className="two-col-grid">
          {others.map((o) => (
            <Link key={o.id} href={`/projects/${o.id}`} className="related-project-card">
              <span className="mono" dir="ltr">
                REF / {o.num}
              </span>
              <strong>{o.title}</strong>
              <p>{o.description}</p>
              <span className="text-link">
                بررسی معماری
                <ArrowUpLeft size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
