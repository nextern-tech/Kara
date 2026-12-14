import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { faqs } from "@/lib/content";
import { Kicker } from "@/components/brand";
import { Breadcrumb } from "@/components/sections";
export const metadata: Metadata = { title: "پرسش‌های متداول" };
export default function FaqPage() {
  const groups = [...new Set(faqs.map((f) => f.group))];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="پرسش‌های متداول" />
          <Kicker>پیش از شروع</Kicker>
          <h1>
            پرسش‌های <em>متداول</em>
          </h1>
          <p>پاسخ رایج‌ترین پرسش‌ها درباره همکاری، پیگیری، حساب کاربری و استخدام.</p>
        </div>
      </section>
      <section className="shell listing-section">
        {groups.map((g) => (
          <div className="faq-block" key={g}>
            <div className="faq-heading">
              <h2>{g}</h2>
            </div>
            <div className="faq-list">
              {faqs
                .filter((f) => f.group === g)
                .map((f) => (
                  <details key={f.q}>
                    <summary>
                      {f.q}
                      <Plus size={16} />
                    </summary>
                    <p>{f.a}</p>
                  </details>
                ))}
            </div>
          </div>
        ))}
        <p className="faq-more">
          پاسخ پرسش خود را پیدا نکردید؟ <Link href="/contact">با ما تماس بگیرید</Link>.
        </p>
      </section>
    </>
  );
}
