import Link from "next/link";
import { ArrowLeft } from "lucide-react";
export default function NotFound() {
  return (
    <section className="shell not-found">
      <span className="mono" dir="ltr">
        404 / kara
      </span>
      <h1>این مسیر پیدا نشد.</h1>
      <p>ممکن است آدرس تغییر کرده باشد. از صفحه اصلی ادامه دهید.</p>
      <Link className="button primary" href="/">
        بازگشت به صفحه اصلی
        <ArrowLeft size={16} />
      </Link>
    </section>
  );
}
