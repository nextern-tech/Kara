import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, Briefcase, MapPin, Users } from "lucide-react";
import { jobs } from "@/lib/content";
import { Breadcrumb, FeatureList } from "@/components/sections";
import { Kicker } from "@/components/brand";
import { ApplicationForm } from "@/components/application-form";

export const generateStaticParams = () => jobs.map((j) => ({ slug: j.id }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const j = jobs.find((j) => j.id === slug);
  return { title: j?.title, description: j?.summary };
}

export default async function JobPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const j = jobs.find((j) => j.id === slug);
  if (!j) notFound();
  return (
    <div className="shell detail-page">
      <Breadcrumb current={j.title} parent={{ title: "فرصت‌های شغلی", href: "/careers" }} />
      <header className="article-head">
        <Kicker>{j.team}</Kicker>
        <h1>{j.title}</h1>
        <p>{j.summary}</p>
        <div className="article-meta">
          <span>
            <Briefcase size={14} />
            {j.type}
          </span>
          <span>
            <MapPin size={14} />
            {j.location}
          </span>
          <span>
            <Users size={14} />
            {j.team}
          </span>
          <span>
            <Award size={14} />
            {j.compensation}
          </span>
        </div>
      </header>
      <div className="detail-columns">
        <article className="detail-article">
          <h2>مسئولیت‌ها</h2>
          <FeatureList values={j.responsibilities} />
          <h2>مهارت‌ها و تجربه</h2>
          <FeatureList values={j.requirements} />
        </article>
        <aside className="detail-aside" id="apply">
          <h3>ارسال درخواست همکاری</h3>
          <ApplicationForm jobId={j.id} />
        </aside>
      </div>
      <Link href="/careers" className="section-link back-link">
        همه موقعیت‌ها
        <ArrowLeft size={15} />
      </Link>
    </div>
  );
}
