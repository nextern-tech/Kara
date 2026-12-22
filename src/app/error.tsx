"use client";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
export default function ErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="shell not-found" role="alert">
      <span className="mono" dir="ltr">
        kara / RETRY
      </span>
      <h1>بارگذاری این بخش کامل نشد.</h1>
      <p>لطفاً اتصال خود را بررسی کنید و دوباره تلاش کنید.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button onClick={reset} className="button primary">
          <RotateCcw size={15} />
          تلاش دوباره
        </button>
        <Link className="button secondary" href="/">
          صفحه اصلی
        </Link>
      </div>
    </section>
  );
}
