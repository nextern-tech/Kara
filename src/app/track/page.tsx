import type { Metadata } from "next";
import { TrackingForm } from "@/components/inquiry-dialog";
import { Kicker } from "@/components/brand";
import { Breadcrumb } from "@/components/sections";
export const metadata: Metadata = { title: "پیگیری درخواست", robots: { index: false } };
export default function TrackPage() {
  return (
    <>
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="پیگیری درخواست" />
          <Kicker>وضعیت همکاری</Kicker>
          <h1>
            پیگیری <em>درخواست</em>
          </h1>
          <p>
            با ایمیل ثبت‌شده و کد پیگیری (<span dir="ltr">OX-...</span> برای مشاوره یا <span dir="ltr">OXJ-...</span>{" "}
            برای استخدام)، آخرین وضعیت و تاریخچه مراحل را ببینید.
          </p>
        </div>
      </section>
      <section className="shell form-page">
        <div className="form-card">
          <TrackingForm />
        </div>
      </section>
    </>
  );
}
