"use client";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { faNumber, projects } from "@/lib/catalog";
import { normalizePersian } from "@/lib/format";
import { ProjectCard } from "./sections";

const ALL = "همه پروژه‌ها";

export function ProjectExplorer() {
  const [filter, setFilter] = useState(ALL);
  const [query, setQuery] = useState("");
  const items = useMemo(() => {
    const q = normalizePersian(query);
    return projects.filter((p) => {
      if (filter !== ALL && filter !== p.category) return false;
      if (!q) return true;
      const hay = normalizePersian(
        `${p.title} ${p.description} ${p.domain} ${p.en} ${p.stack.join(" ")} ${p.tags.join(" ")}`,
      );
      return hay.includes(q);
    });
  }, [filter, query]);

  return (
    <>
      <div className="portfolio-tools">
        <div className="filter-tabs" aria-label="فیلتر حوزه پروژه">
          {[ALL, "زیرساخت", "نرم‌افزار", "هوش مصنوعی", "مشاوره"].map((t) => (
            <button
              type="button"
              aria-pressed={filter === t}
              key={t}
              className={filter === t ? "selected" : ""}
              onClick={() => setFilter(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="search-box">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی الگو یا فناوری…"
            aria-label="جستجوی پروژه"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="پاک کردن جستجو">
              <X size={14} />
            </button>
          )}
        </label>
      </div>
      <div className="results-count" role="status">
        {faNumber(items.length)} الگوی مرجع
      </div>
      {items.length ? (
        <div className="project-grid">
          {items.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={32} />
          <h3>موردی پیدا نشد</h3>
          <p>عبارت دیگری جستجو کنید یا فیلترها را بردارید.</p>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setFilter(ALL);
              setQuery("");
            }}
          >
            نمایش همه پروژه‌ها
          </button>
        </div>
      )}
    </>
  );
}
