"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpLeft, ChevronDown, LogOut, Menu, Search, UserRound, X } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { Brand } from "./brand";
import { useUI } from "@/lib/store";

export type ServiceLink = { id: string; num: string; title: string; short: string };
type Item = { href: string; label: string; hint?: string };

const company: Item[] = [
  { href: "/about", label: "درباره اونیکس", hint: "داستان و اصول همکاری ما" },
  { href: "/team", label: "ساختار تیم", hint: "واحدها و نقش‌های تخصصی" },
  { href: "/careers", label: "فرصت‌های شغلی", hint: "به تیم ما بپیوندید" },
  { href: "/engagement", label: "مدل‌های همکاری", hint: "پروژه‌محور، تیم اختصاصی، پشتیبانی" },
  { href: "/faq", label: "پرسش‌های متداول", hint: "پاسخ پرسش‌های رایج" },
];
const flat: Item[] = [
  { href: "/projects", label: "پروژه‌ها" },
  { href: "/insights", label: "بینش‌ها" },
  { href: "/contact", label: "تماس" },
];

const isActive = (path: string, href: string) => path === href || path.startsWith(href + "/");

export function Header({ services }: { services: ServiceLink[] }) {
  const path = usePathname();
  const { data: session, status } = useSession();
  const authed = status === "authenticated" && !!session?.user;
  const displayName = session?.user?.name?.trim() || "حساب من";
  const initial = displayName.charAt(0);
  const [open, setOpen] = useState<"services" | "company" | "account" | null>(null); // desktop dropdown
  const [drawer, setDrawer] = useState(false); // mobile drawer
  const [section, setSection] = useState<"services" | "company" | null>(null); // drawer accordion
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const openModal = useUI((s) => s.open);

  // Close all menus whenever the route changes.
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    setLastPath(path);
    setOpen(null);
    setDrawer(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setDrawer(false);
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  // Lock page scroll behind the open drawer.
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawer]);

  const servicesActive = path.startsWith("/services");
  const companyActive = company.some((c) => isActive(path, c.href));
  const consult = () => {
    setDrawer(false);
    setOpen(null);
    openModal("inquiry");
  };
  const logout = () => {
    setOpen(null);
    setDrawer(false);
    void signOut({ redirectTo: "/" });
  };

  return (
    <>
      <header ref={ref} className={`nb ${scrolled ? "nb-scrolled" : ""}`}>
        <div className="shell nb-bar">
          <Brand />

          <nav className="nb-desktop" aria-label="منوی اصلی">
            <div className="nb-group">
              <button
                type="button"
                className={`nb-link ${servicesActive ? "is-active" : ""}`}
                aria-expanded={open === "services"}
                aria-controls="nb-services"
                onClick={() => setOpen(open === "services" ? null : "services")}
              >
                خدمات
                <ChevronDown size={14} className={open === "services" ? "nb-turn" : ""} />
              </button>
              {open === "services" && (
                <div className="nb-panel nb-mega" id="nb-services">
                  <div className="nb-mega-grid">
                    {services.map((s) => (
                      <Link
                        key={s.id}
                        href={`/services/${s.id}`}
                        className="nb-mega-item"
                        aria-current={isActive(path, `/services/${s.id}`) ? "page" : undefined}
                      >
                        <span className="nb-num" dir="ltr">
                          {s.num}
                        </span>
                        <span>
                          <strong>{s.title}</strong>
                          <small>{s.short}</small>
                        </span>
                      </Link>
                    ))}
                  </div>
                  <div className="nb-mega-foot">
                    <Link href="/services">
                      همه خدمات و راهکارها
                      <ArrowLeft size={15} />
                    </Link>
                    <Link href="/engagement">مدل‌های همکاری</Link>
                  </div>
                </div>
              )}
            </div>

            {flat.slice(0, 2).map((i) => (
              <Link
                key={i.href}
                href={i.href}
                className={`nb-link ${isActive(path, i.href) ? "is-active" : ""}`}
                aria-current={isActive(path, i.href) ? "page" : undefined}
              >
                {i.label}
              </Link>
            ))}

            <div className="nb-group">
              <button
                type="button"
                className={`nb-link ${companyActive ? "is-active" : ""}`}
                aria-expanded={open === "company"}
                aria-controls="nb-company"
                onClick={() => setOpen(open === "company" ? null : "company")}
              >
                شرکت
                <ChevronDown size={14} className={open === "company" ? "nb-turn" : ""} />
              </button>
              {open === "company" && (
                <div className="nb-panel nb-list" id="nb-company">
                  {company.map((c) => (
                    <Link key={c.href} href={c.href} aria-current={isActive(path, c.href) ? "page" : undefined}>
                      <strong>{c.label}</strong>
                      <small>{c.hint}</small>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/contact"
              className={`nb-link ${isActive(path, "/contact") ? "is-active" : ""}`}
              aria-current={isActive(path, "/contact") ? "page" : undefined}
            >
              تماس
            </Link>
          </nav>

          <div className="nb-actions">
            <Link href="/search" className="nb-icon nb-hide-sm" aria-label="جستجو در سایت" title="جستجو">
              <Search size={17} />
            </Link>
            {authed ? (
              <div className="nb-group nb-hide-sm">
                <button
                  type="button"
                  className={`nb-link nb-user ${open === "account" ? "is-open" : ""}`}
                  aria-expanded={open === "account"}
                  aria-controls="nb-account"
                  onClick={() => setOpen(open === "account" ? null : "account")}
                  title={displayName}
                >
                  <span className="nb-avatar" aria-hidden="true">
                    {initial}
                  </span>
                  <span className="nb-user-name">{displayName}</span>
                  <ChevronDown size={14} className={open === "account" ? "nb-turn" : ""} />
                </button>
                {open === "account" && (
                  <div className="nb-panel nb-list nb-account-panel" id="nb-account">
                    <div className="nb-account-head">
                      <strong>{displayName}</strong>
                      {session?.user?.email && (
                        <small dir="ltr">{session.user.email}</small>
                      )}
                    </div>
                    <Link
                      href="/account"
                      aria-current={isActive(path, "/account") ? "page" : undefined}
                      onClick={() => setOpen(null)}
                    >
                      <strong>حساب کاربری</strong>
                      <small>درخواست‌ها و پیگیری‌ها</small>
                    </Link>
                    {session?.user?.role !== "admin" && (
                      <Link href="/account/settings" onClick={() => setOpen(null)}>
                        <strong>تنظیمات حساب</strong>
                        <small>گذرواژه و اطلاعات تماس</small>
                      </Link>
                    )}
                    <button type="button" className="nb-account-out" onClick={logout}>
                      <LogOut size={15} />
                      خروج از حساب
                    </button>
                  </div>
                )}
              </div>
            ) : status === "loading" ? (
              <span className="nb-icon nb-hide-sm" aria-hidden="true">
                <UserRound size={17} />
              </span>
            ) : (
              <Link href="/login" className="nb-link nb-login nb-hide-sm" aria-label="ورود به حساب کاربری">
                <UserRound size={16} />
                ورود
              </Link>
            )}
            <button type="button" className="button primary nb-cta" onClick={consult}>
              درخواست مشاوره
              <ArrowUpLeft size={15} />
            </button>
            <button
              type="button"
              className="nb-icon nb-toggle"
              aria-label={drawer ? "بستن منو" : "باز کردن منو"}
              aria-expanded={drawer}
              aria-controls="nb-drawer"
              onClick={() => setDrawer(!drawer)}
            >
              {drawer ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
      {/* The drawer lives outside <header>: its backdrop-filter would otherwise become the
          containing block for these fixed elements and collapse them to the header height. */}
      <div className="nb-backdrop" hidden={!drawer} onClick={() => setDrawer(false)} />
      <nav id="nb-drawer" className="nb-drawer" aria-label="منوی موبایل" hidden={!drawer}>
        <div className="nb-drawer-body">
          <Link href="/" className="nb-d-link" aria-current={path === "/" ? "page" : undefined}>
            صفحه اصلی
          </Link>

          <button
            type="button"
            className="nb-d-link nb-d-toggle"
            aria-expanded={section === "services"}
            onClick={() => setSection(section === "services" ? null : "services")}
          >
            خدمات و راهکارها
            <ChevronDown size={16} className={section === "services" ? "nb-turn" : ""} />
          </button>
          {section === "services" && (
            <div className="nb-d-sub">
              {services.map((s) => (
                <Link key={s.id} href={`/services/${s.id}`}>
                  <span className="nb-num" dir="ltr">
                    {s.num}
                  </span>
                  {s.title}
                </Link>
              ))}
              <Link href="/services" className="nb-d-all">
                همه خدمات
                <ArrowLeft size={14} />
              </Link>
            </div>
          )}

          {flat.slice(0, 2).map((i) => (
            <Link
              key={i.href}
              href={i.href}
              className="nb-d-link"
              aria-current={isActive(path, i.href) ? "page" : undefined}
            >
              {i.label}
            </Link>
          ))}

          <button
            type="button"
            className="nb-d-link nb-d-toggle"
            aria-expanded={section === "company"}
            onClick={() => setSection(section === "company" ? null : "company")}
          >
            شرکت
            <ChevronDown size={16} className={section === "company" ? "nb-turn" : ""} />
          </button>
          {section === "company" && (
            <div className="nb-d-sub">
              {company.map((c) => (
                <Link key={c.href} href={c.href}>
                  {c.label}
                </Link>
              ))}
            </div>
          )}

          <Link href="/contact" className="nb-d-link" aria-current={isActive(path, "/contact") ? "page" : undefined}>
            تماس با ما
          </Link>
        </div>

        <div className="nb-drawer-foot">
          <button type="button" className="button primary full" onClick={consult}>
            درخواست مشاوره
            <ArrowUpLeft size={15} />
          </button>
          <div className="nb-d-row">
            {authed ? (
              <Link href="/account" className="button secondary" onClick={() => setDrawer(false)}>
                <UserRound size={15} />
                حساب کاربری
              </Link>
            ) : (
              <Link href="/login" className="button secondary" onClick={() => setDrawer(false)}>
                <UserRound size={15} />
                ورود / ثبت‌نام
              </Link>
            )}
            <Link href="/search" className="button secondary" onClick={() => setDrawer(false)}>
              <Search size={15} />
              جستجو
            </Link>
          </div>
          {authed && (
            <button type="button" className="text-link nb-d-signout" onClick={logout}>
              <LogOut size={14} />
              خروج از حساب
            </button>
          )}
          <Link href="/track" className="text-link">
            پیگیری درخواست
          </Link>
        </div>
      </nav>
    </>
  );
}
