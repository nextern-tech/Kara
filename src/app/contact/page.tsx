import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpLeft, Mail, MessagesSquare, Phone, Plus, ScanLine } from "lucide-react";
import { Kicker } from "@/components/brand";
import { ConsultButton, TrackButton } from "@/components/controls";
import { Breadcrumb } from "@/components/sections";
import { faqs } from "@/lib/content";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "تماس با ما",
  description: "ثبت درخواست مشاوره، پیگیری وضعیت درخواست و راه‌های ارتباط با گروه مهندسی اونیکس.",
};

export default function ContactPage() {
  const topFaqs = faqs.slice(0, 5);
  return (
    <>
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="تماس با ما" />
          <Kicker>در ارتباط باشیم</Kicker>
          <h1>
            از یک <em>گفت‌وگو</em> شروع کنیم.
          </h1>
          <p>برای بررسی یک پروژه تازه، پرسش فنی یا پیگیری درخواست ثبت‌شده، از مسیرهای زیر استفاده کنید.</p>
          <span className="intro-index mono" dir="ltr">
            CONTACT / ONYX
          </span>
        </div>
      </section>
      <section className="shell listing-section">
        <div className="contact-options">
          <article className="contact-card featured">
            <MessagesSquare size={30} strokeWidth={1.4} />
            <h2>مشاوره و شروع همکاری</h2>
            <p>نیازهای فنی خود را ثبت کنید تا کد پیگیری اختصاصی دریافت کرده و موضوع توسط تیم مرتبط بررسی شود.</p>
            <ConsultButton />
          </article>
          <article className="contact-card">
            <ScanLine size={30} strokeWidth={1.4} />
            <h2>پیگیری درخواست</h2>
            <p>با ایمیل و کد پیگیری (OX برای مشاوره یا OXJ برای استخدام)، آخرین وضعیت و تاریخچه را ببینید.</p>
            <TrackButton className="button secondary" />
          </article>
          <article className="contact-card">
            <Mail size={30} strokeWidth={1.4} />
            <h2>ارتباط مستقیم</h2>
            <p>
              {siteConfig.contactEmail
                ? "برای مکاتبات سازمانی و پرسش‌های عمومی می‌توانید مستقیم ایمیل ارسال کنید."
                : "کانال رسمی دریافت و ثبت پیام‌ها، سامانه درخواست مشاوره است تا هر پیام کد پیگیری و سابقه داشته باشد."}
            </p>
            {siteConfig.contactEmail ? (
              <a className="contact-email" href={`mailto:${siteConfig.contactEmail}`} dir="ltr">
                {siteConfig.contactEmail}
                <ArrowUpLeft size={15} />
              </a>
            ) : (
              <Link className="button secondary" href="/consultation">
                رفتن به فرم ثبت درخواست
                <ArrowUpLeft size={15} />
              </Link>
            )}
            {siteConfig.contactPhone && (
              <a className="contact-email mt-2" href={`tel:${siteConfig.contactPhone}`} dir="ltr">
                <Phone size={14} />
                {siteConfig.contactPhone}
              </a>
            )}
          </article>
        </div>
      </section>
      <section className="shell faq-block">
        <div className="faq-heading">
          <Kicker>پیش از شروع</Kicker>
          <h2>پرسش‌های متداول</h2>
          <Link href="/faq" className="text-link mt-3">
            مشاهده همه پرسش‌ها
            <ArrowUpLeft size={14} />
          </Link>
        </div>
        <div className="faq-list">
          {topFaqs.map((item) => (
            <details key={item.q}>
              <summary>
                {item.q}
                <Plus size={16} />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
