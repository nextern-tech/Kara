import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Breadcrumb, CTASection, ProcessSection, ServiceCards } from "@/components/sections";
import { Kicker } from "@/components/brand";
export const metadata: Metadata = { title: "خدمات و راهکارها" };
export default function ServicesPage() {
  return (
    <>
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="خدمات و راهکارها" />
          <Kicker>تخصص‌های اونیکس</Kicker>
          <h1>
            راهکارهای <em>یکپارچه</em>
          </h1>
          <p>چهار تخصص مکمل، از بنیان زیرساخت تا تصمیم‌گیری هوشمند.</p>
          <span className="intro-index mono" dir="ltr">
            CAPABILITIES / 004
          </span>
        </div>
      </section>
      <section className="shell listing-section">
        <ServiceCards />
        <Link className="section-link back-link mt-8" href="/engagement">
          آشنایی با مدل‌های همکاری
          <ArrowLeft size={15} />
        </Link>
      </section>
      <ProcessSection />
      <CTASection />
    </>
  );
}
