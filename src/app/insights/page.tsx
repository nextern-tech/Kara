import type { Metadata } from "next";
import { insights } from "@/lib/content";
import { Breadcrumb, CTASection } from "@/components/sections";
import { Kicker } from "@/components/brand";
import { InsightExplorer } from "@/components/insight-explorer";

export const metadata: Metadata = {
  title: "بینش‌ها و مقالات",
  description: "مقالات تخصصی اونیکس درباره زیرساخت، نرم‌افزار و داده.",
  alternates: { types: { "application/rss+xml": "/insights/feed.xml" } },
};

export default function InsightsPage() {
  return (
    <>
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="بینش‌ها" />
          <Kicker>دانش تیم اونیکس</Kicker>
          <h1>
            بینش‌ها و <em>مقالات</em>
          </h1>
          <p>تجربه‌های عملی تیم ما از پروژه‌های زیرساخت، نرم‌افزار و داده؛ بی‌واسطه و کاربردی.</p>
          <span className="intro-index mono" dir="ltr">
            INSIGHTS / 00{insights.length}
          </span>
        </div>
      </section>
      <section className="shell listing-section">
        <InsightExplorer />
      </section>
      <CTASection />
    </>
  );
}
