import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpLeft, Search } from "lucide-react";
import { projects, services, faNumber } from "@/lib/catalog";
import { faqs, insights, jobs, team } from "@/lib/content";
import { normalizePersian as norm } from "@/lib/format";
import { Kicker } from "@/components/brand";
import { Breadcrumb } from "@/components/sections";

export const metadata: Metadata = { title: "جستجو", robots: { index: false } };

// Static search index covering all public services, projects, articles, jobs, FAQs, and team members.
const index = [
  ...services.map((s) => ({
    type: "خدمت",
    title: s.title,
    text: `${s.short} ${s.intro} ${s.features.join(" ")} ${s.stack.join(" ")}`,
    href: `/services/${s.id}`,
  })),
  ...projects.map((p) => ({
    type: "پروژه",
    title: p.title,
    text: `${p.description} ${p.challenge} ${p.solution} ${p.tags.join(" ")} ${p.stack.join(" ")}`,
    href: `/projects/${p.id}`,
  })),
  ...insights.map((a) => ({
    type: "مقاله",
    title: a.title,
    text: `${a.excerpt} ${a.sections.map((s) => s.heading + " " + s.body.join(" ")).join(" ")}`,
    href: `/insights/${a.id}`,
  })),
  ...jobs.map((j) => ({
    type: "فرصت شغلی",
    title: j.title,
    text: `${j.summary} ${j.team} ${j.requirements.join(" ")}`,
    href: `/careers/${j.id}`,
  })),
  ...faqs.map((f) => ({ type: "پرسش", title: f.q, text: f.a, href: "/faq" })),
  ...team.map((m) => ({ type: "تیم", title: m.name, text: `${m.role} ${m.bio}`, href: "/team" })),
];

const categories = ["همه", "خدمت", "پروژه", "مقاله", "فرصت شغلی", "پرسش", "تیم"] as const;

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const cat = categories.includes(sp.cat as (typeof categories)[number]) ? sp.cat! : "همه";
  const terms = norm(q).split(/\s+/).filter(Boolean);

  const matched = terms.length
    ? index
        .map((i) => {
          const t = norm(i.title);
          const b = norm(i.text);
          const score = terms.reduce((s, w) => s + (t.includes(w) ? 3 : 0) + (b.includes(w) ? 1 : 0), 0);
          return { ...i, score, ok: terms.every((w) => t.includes(w) || b.includes(w)) };
        })
        .filter((i) => i.ok)
        .sort((a, b) => b.score - a.score)
    : [];

  const results = cat === "همه" ? matched : matched.filter((r) => r.type === cat);

  return (
    <>
      <section className="page-intro grid-paper">
        <div className="shell">
          <Breadcrumb current="جستجو" />
          <Kicker>جستجو در اونیکس</Kicker>
          <h1>
            {q ? (
              <>
                نتایج «<em>{q}</em>»
              </>
            ) : (
              "جستجو"
            )}
          </h1>
          <form className="search-box big-search" role="search" action="/search">
            <Search size={18} />
            <input
              name="q"
              defaultValue={q}
              placeholder="خدمات، پروژه‌ها، مقالات، فرصت‌های شغلی…"
              aria-label="عبارت جستجو"
              autoFocus
            />
            <button className="button primary">جستجو</button>
          </form>
        </div>
      </section>
      <section className="shell listing-section">
        {q && (
          <>
            <div className="filter-tabs mb-4" aria-label="فیلتر نوع نتیجه">
              {categories.map((c) => {
                const countInCat = c === "همه" ? matched.length : matched.filter((m) => m.type === c).length;
                if (c !== "همه" && countInCat === 0) return null;
                return (
                  <Link
                    key={c}
                    href={`/search?q=${encodeURIComponent(q)}${c === "همه" ? "" : `&cat=${encodeURIComponent(c)}`}`}
                    className={cat === c ? "selected" : ""}
                  >
                    {c} ({faNumber(countInCat)})
                  </Link>
                );
              })}
            </div>
            <div className="results-count" role="status">
              {faNumber(results.length)} نتیجه
            </div>
          </>
        )}
        {results.length ? (
          <div className="insight-list">
            {results.map((r) => (
              <Link key={r.href + r.title} href={r.href} className="insight-row">
                <span className="status-tag">{r.type}</span>
                <div>
                  <h3>{r.title}</h3>
                  <small>{r.text.slice(0, 140)}…</small>
                </div>
                <ArrowUpLeft size={17} />
              </Link>
            ))}
          </div>
        ) : q ? (
          <div className="empty-state">
            <Search size={30} />
            <h3>نتیجه‌ای پیدا نشد</h3>
            <p>عبارت کوتاه‌تر یا واژه‌ای دیگر را امتحان کنید.</p>
          </div>
        ) : (
          <div className="search-hints">
            {["زیرساخت ابری", "هوش مصنوعی", "استخدام", "پیگیری", "Kubernetes"].map((h) => (
              <Link key={h} href={`/search?q=${encodeURIComponent(h)}`} className="section-link">
                {h}
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
