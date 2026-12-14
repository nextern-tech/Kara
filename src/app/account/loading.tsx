import { LoaderCircle } from "lucide-react";
export default function LoadingAccount() {
  return (
    <section className="shell not-found" role="status">
      <LoaderCircle size={28} className="spin text-blue-600" />
      <p>در حال آماده‌سازی فضای همکاری…</p>
    </section>
  );
}
