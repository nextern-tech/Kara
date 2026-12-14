import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { engagementModels } from "@/lib/catalog";
import { Kicker } from "@/components/brand";
import { Breadcrumb, CTASection, FeatureList } from "@/components/sections";
import { ScopeEstimator } from "@/components/scope-estimator";

export const metadata: Metadata = {
  title: "مدل‌های همکاری",
  description: "شیوه‌های همکاری با اونیکس: پروژه‌محور، تیم اختصاصی، مشاوره و برآوردگر اولیه محدوده.",
};

export default function EngagementPage() {
  return (
    <>
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="مدل‌های همکاری" parent={{ title: "خدمات", href: "/services" }} />
          <Kicker>شیوه همکاری</Kicker>
          <h1>
            مدلی متناسب با <em>مسیر شما</em>
          </h1>
          <p>هر سازمان شرایط متفاوتی دارد؛ ساختار همکاری متناسب با محدوده، سرعت و ظرفیت تیم داخلی شما تنظیم می‌شود.</p>
        </div>
      </section>
      <section className="shell listing-section">
        <div className="model-grid">
          {engagementModels.map((m) => (
            <article key={m.id} className={`model-card ${m.featured ? "featured" : ""}`}>
              {m.featured && <span className="model-badge">مناسب توسعه مستمر</span>}
              <span className="mono" dir="ltr">
                {m.en}
              </span>
              <h2>{m.title}</h2>
              <p>{m.fit}</p>
              <FeatureList values={m.items} />
              <Link
                className={`button ${m.featured ? "primary" : "secondary"} full`}
                href={`/consultation?summary=${encodeURIComponent(`مدل همکاری موردنظر: ${m.title} (${m.en})`)}`}
              >
                گفت‌وگو درباره این مدل
                <ArrowLeft size={15} />
              </Link>
            </article>
          ))}
        </div>
        <div id="estimator" className="mt-10">
          <ScopeEstimator />
        </div>
      </section>
      <CTASection />
    </>
  );
}
