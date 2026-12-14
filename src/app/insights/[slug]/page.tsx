import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpLeft, BookOpen, Clock3 } from "lucide-react";
import { insights } from "@/lib/content";
import { Breadcrumb } from "@/components/sections";
import { Kicker } from "@/components/brand";
import { ConsultButton } from "@/components/controls";
import { JsonLd } from "@/components/json-ld";
import { ReadingProgress, ShareButton } from "@/components/article-tools";
import { siteConfig } from "@/lib/site";

export const generateStaticParams = () => insights.map((a) => ({ slug: a.id }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = insights.find((item) => item.id === slug);
  return {
    title: a?.title,
    description: a?.excerpt,
    openGraph: { type: "article", title: a?.title, description: a?.excerpt },
  };
}

export default async function InsightPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = insights.find((item) => item.id === slug);
  if (!a) notFound();
  const related = insights.filter((x) => x.id !== a.id);
  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.excerpt,
    datePublished: a.date,
    dateModified: a.date,
    inLanguage: "fa-IR",
    author: { "@type": "Person", name: a.authorName },
    publisher: { "@type": "Organization", name: siteConfig.legalName },
    ...(siteConfig.origin
      ? {
          url: `${siteConfig.origin}/insights/${a.id}`,
          mainEntityOfPage: `${siteConfig.origin}/insights/${a.id}`,
          image: `${siteConfig.origin}${a.image}`,
        }
      : {}),
  };

  return (
    <>
      <JsonLd data={articleLd} />
      <ReadingProgress />
      <div className="shell detail-page">
        <Breadcrumb current={a.title} parent={{ title: "بینش‌ها", href: "/insights" }} />
        <header className="article-head">
          <Kicker>{a.category}</Kicker>
          <h1>{a.title}</h1>
          <p>{a.excerpt}</p>
          <div className="article-meta">
            <span>
              <BookOpen size={14} />
              {a.authorName} · {a.authorRole}
            </span>
            <span>{a.edition}</span>
            <span>
              <Clock3 size={14} />
              زمان مطالعه: {a.readTime}
            </span>
          </div>
        </header>
        <div className="case-cover">
          <Image src={a.image} alt={a.alt} width={1200} height={627} priority />
        </div>
        <div className="detail-columns">
          <article className="article-body">
            <nav className="toc-box" aria-label="فهرست مطالب">
              <strong>در این راهنما می‌خوانید</strong>
              <ol>
                {a.sections.map((s, idx) => (
                  <li key={s.heading}>
                    <a href={`#sec-${idx}`}>{s.heading}</a>
                  </li>
                ))}
              </ol>
            </nav>
            {a.sections.map((s, idx) => (
              <section key={s.heading} id={`sec-${idx}`}>
                <h2>{s.heading}</h2>
                {s.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </section>
            ))}
            <div className="author-box">
              <span className="team-avatar" aria-hidden="true" dir="ltr">
                OX
              </span>
              <div>
                <strong>{a.authorName}</strong>
                <span>{a.authorRole}</span>
              </div>
              <Link href="/team" className="section-link">
                ساختار تیم
              </Link>
            </div>
          </article>
          <aside className="detail-aside">
            <h3>درباره این موضوع گفت‌وگو کنیم</h3>
            <p>اگر سازمان شما با چالشی مشابه روبه‌روست، تیم اونیکس آماده بررسی فنی آن است.</p>
            <ConsultButton className="button primary full">درخواست مشاوره</ConsultButton>
            <ShareButton title={a.title} />
            <h3 className="related-title">راهنماهای دیگر</h3>
            {related.map((r) => (
              <Link className="related-link" key={r.id} href={`/insights/${r.id}`}>
                {r.title}
                <ArrowUpLeft size={14} />
              </Link>
            ))}
          </aside>
        </div>
        <Link href="/insights" className="section-link back-link">
          همه مقالات
          <ArrowLeft size={15} />
        </Link>
      </div>
    </>
  );
}
