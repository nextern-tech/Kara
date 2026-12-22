import Link from "next/link";
import { ArrowUpLeft, Mail, MapPin, Phone } from "lucide-react";
import { Brand } from "./brand";
import { NewsletterForm } from "./newsletter-form";
import { services } from "@/lib/catalog";
import { siteConfig } from "@/lib/site";

export function Footer() {
  return (
    <footer className="footer">
      <div className="shell">
        <div className="footer-columns">
          <div className="footer-intro">
            <Brand />
            <p>
              {siteConfig.tagline}
              <br />
              طراحی و اجرای راهکارهای زیرساخت، نرم‌افزار و داده.
            </p>
            <span className="availability">
              <i />
              پذیرش درخواست‌های مشاوره و همکاری
            </span>
            <NewsletterForm />
          </div>
          <div>
            <h3>دسترسی سریع</h3>
            <Link href="/about">درباره اونیکس</Link>
            <Link href="/projects">معماری‌های مرجع</Link>
            <Link href="/insights">بینش‌ها و مقالات</Link>
            <Link href="/team">ساختار تیم</Link>
            <Link href="/careers">فرصت‌های شغلی</Link>
            <Link href="/faq">پرسش‌های متداول</Link>
            <Link href="/search">جستجو</Link>
          </div>
          <div>
            <h3>خدمات و راهکارها</h3>
            {services.map((s) => (
              <Link key={s.id} href={`/services/${s.id}`}>
                {s.title}
              </Link>
            ))}
            <Link href="/engagement">مدل‌های همکاری</Link>
          </div>
          <div>
            <h3>در ارتباط باشیم</h3>
            {siteConfig.contactEmail && (
              <a className="footer-mail" href={`mailto:${siteConfig.contactEmail}`}>
                <Mail size={15} />
                <span dir="ltr">{siteConfig.contactEmail}</span>
              </a>
            )}
            {siteConfig.contactPhone && (
              <a className="footer-mail" href={`tel:${siteConfig.contactPhone}`}>
                <Phone size={15} />
                <span dir="ltr">{siteConfig.contactPhone}</span>
              </a>
            )}
            <p className="footer-location">
              <MapPin size={15} />
              {siteConfig.location}
            </p>
            <Link href="/contact">تماس با ما</Link>
            <Link href="/consultation">درخواست مشاوره</Link>
            <Link href="/track">پیگیری درخواست</Link>
            <Link href="/account">حساب کاربری</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {siteConfig.copyrightYear} {siteConfig.legalName}
          </span>
          <Link href="/privacy">
            حریم خصوصی
            <ArrowUpLeft size={12} />
          </Link>
          <Link href="/terms">
            شرایط استفاده
            <ArrowUpLeft size={12} />
          </Link>
          <span className="mono" dir="ltr">
            kara / ENGINEERING GROUP
          </span>
          <span className="built-by">
            ساخته‌شده توسط <strong dir="ltr">{siteConfig.creator}</strong>
          </span>
        </div>
      </div>
    </footer>
  );
}
