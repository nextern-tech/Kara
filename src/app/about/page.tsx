import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Kicker } from "@/components/brand";
import { Breadcrumb, CTASection, ProcessSection } from "@/components/sections";
export const metadata: Metadata = { title: "درباره اونیکس" };
export default function AboutPage() {
  return (
    <>
      <section className="grid-paper">
        <div className="shell pt-6">
          <Breadcrumb current="درباره اونیکس" />
          <div className="about-lead">
            <div className="about-copy">
              <Kicker>چه کسانی هستیم</Kicker>
              <h1>
                یک تیم،
                <br />
                <em>چندین تخصص.</em>
              </h1>
              <p>
                اونیکس یک گروه مهندسی و فناوری است که میان زیرساخت، نرم‌افزار و داده پیوند برقرار می‌کند. ما از یک باور
                ساده شروع کردیم: فناوری زمانی ارزشمند است که مسئله‌ای واقعی را حل کند.
              </p>
              <p>
                امروز، تیمی متشکل از مهندسان، طراحان و تحلیلگران، در کنار کسب‌وکارهای آینده‌نگر کار می‌کند تا راهکارهایی
                قابل اتکا و ماندگار بسازد.
              </p>
            </div>
            <div className="about-photo">
              <Image
                src="/images/architecture.jpg"
                width={900}
                height={620}
                priority
                alt="نمای هندسی و مدرن معماری، الهام‌بخش هویت اونیکس"
              />
              <span className="mono" dir="ltr">
                kara / OUR STORY
              </span>
            </div>
          </div>
        </div>
      </section>
      <section className="shell section-space">
        <div className="section-heading">
          <div>
            <Kicker>اصل‌های همکاری</Kicker>
            <h2>آنچه برای ما مهم است</h2>
          </div>
        </div>
        <div className="about-values">
          {[
            {
              title: "دقت در جزئیات",
              text: "از یک خط کد تا معماری یک مرکز داده، هر تصمیم با دلیل و معیار مشخص گرفته می‌شود.",
            },
            {
              title: "شفافیت در مسیر",
              text: "محدوده کار، زمان‌بندی و پیشرفت پروژه را روشن و قابل پیگیری نگه می‌داریم.",
            },
            {
              title: "همراهی بلندمدت",
              text: "تحویل پروژه پایان همکاری نیست؛ انتقال دانش و پشتیبانی، بخشی از راهکار ماست.",
            },
          ].map((v, i) => (
            <article className="value-card" key={v.title}>
              <span className="mono" dir="ltr">
                PRINCIPLE / 0{i + 1}
              </span>
              <h3>{v.title}</h3>
              <p>{v.text}</p>
            </article>
          ))}
        </div>
        <Link href="/team" className="section-link back-link mt-8">
          آشنایی با ساختار تیم
          <ArrowLeft size={15} />
        </Link>
      </section>
      <ProcessSection />
      <CTASection />
    </>
  );
}
