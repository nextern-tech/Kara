import type { Metadata } from "next";
import { ProjectExplorer } from "@/components/project-explorer";
import { Breadcrumb, CTASection } from "@/components/sections";
import { Kicker } from "@/components/brand";
import { projects } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "معماری‌های مرجع و الگوها",
  description: "الگوهای اجرایی و معماری‌های مرجع اونیکس در حوزه‌های زیرساخت، نرم‌افزار، داده و مشاوره.",
};

export default function Portfolio() {
  return (
    <>
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="پروژه‌ها" />
          <Kicker>الگوهای اجرایی استاندارد</Kicker>
          <h1>
            معماری‌های <em>مرجع</em>
          </h1>
          <p>
            برای حفظ محرمانگی کارفرمایان، به‌جای نام‌های ساختگی، الگوهای معماری، خروجی‌های فنی و روش اجرای استاندارد
            اونیکس را در هر حوزه ارائه می‌کنیم.
          </p>
          <span className="intro-index mono" dir="ltr">
            BLUEPRINTS / {String(projects.length).padStart(3, "0")}
          </span>
        </div>
      </section>
      <section className="shell listing-section">
        <ProjectExplorer />
      </section>
      <CTASection />
    </>
  );
}
