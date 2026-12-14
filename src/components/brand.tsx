import Link from "next/link";
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} width="43" height="47" viewBox="0 0 48 52" fill="none" aria-hidden="true">
      <path d="M24 1 46 13.7 24 26.5 2 13.7Z" fill="#2454DF" />
      <path d="m2 13.7 9.1 5.3v15.1L24 41.6V52L2 39.3Z" fill="#1B304A" />
      <path d="m46 13.7-9.1 5.2v15.2L24 41.6V52l22-12.7Z" fill="#132238" />
      <path d="m11.1 19 12.9 7.5 12.9-7.6v10.4L24 36.8l-12.9-7.5Z" fill="#4270F5" />
      <path d="m24 26.5 12.9-7.6v10.4L24 36.8Z" fill="#133EC4" />
      <path d="m11.1 34.1 4.5-2.6L24 36.8l8.5-4.9 4.4 2.2L24 41.6Z" fill="#E4EBF5" />
      <path d="m24 1 8.4 4.8-22 12.7L2 13.7Z" fill="#4778FF" />
    </svg>
  );
}
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`brand ${light ? "brand-light" : ""}`} aria-label="اونیکس، صفحه اصلی">
      <BrandMark />
      <span className="brand-words">
        <strong>اونیکس</strong>
        <small dir="ltr">ONYX GROUP</small>
      </span>
    </Link>
  );
}
export function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <div className="kicker">
      <i />
      <span>{children}</span>
    </div>
  );
}
