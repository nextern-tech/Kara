import Link from "next/link";

const items = [
  { href: "/admin", label: "نمای کلی" },
  { href: "/account", label: "درخواست‌های مشاوره" },
  { href: "/admin/applications", label: "درخواست‌های استخدام" },
  { href: "/admin/users", label: "کاربران" },
  { href: "/admin/subscribers", label: "خبرنامه" },
  { href: "/admin/audit", label: "دفتر ممیزی" },
  { href: "/account/settings", label: "تنظیمات" },
];

export function AdminNav({ current }: { current: string }) {
  return (
    <nav className="filter-tabs admin-nav" aria-label="بخش‌های مدیریت">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={current === i.href ? "page" : undefined}
          className={current === i.href ? "selected" : ""}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
