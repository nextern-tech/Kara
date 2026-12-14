"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { insights } from "@/lib/content";
import { faNumber } from "@/lib/catalog";

export function InsightExplorer() {
  const [category, setCategory] = useState("همه");
  const categories = ["همه", ...new Set(insights.map((a) => a.category))];
  const items = useMemo(
    () => (category === "همه" ? insights : insights.filter((a) => a.category === category)),
    [category],
  );

  return (
    <>
      <div className="portfolio-tools career-tools">
        <div className="filter-tabs" aria-label="فیلتر موضوع مقالات">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              className={category === c ? "selected" : ""}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <span className="results-count" role="status">
          {faNumber(items.length)} مقاله
        </span>
      </div>
      <div className="project-grid">
        {items.map((a, i) => (
          <Link key={a.id} href={`/insights/${a.id}`} className="project-card">
            <div className="project-image">
              <Image
                src={a.image}
                alt={a.alt}
                width={760}
                height={425}
                priority={i === 0}
                sizes="(max-width: 650px) 94vw, (max-width: 1000px) 46vw, 31vw"
              />
              <span className="project-num mono" dir="ltr">
                ART / {a.num}
              </span>
            </div>
            <div className="project-info">
              <div className="project-meta">
                <span>
                  <i />
                  {a.category}
                </span>
                <span>{a.readTime}</span>
              </div>
              <h3>{a.title}</h3>
              <p>{a.excerpt}</p>
              <div className="project-link">
                مطالعه مقاله
                <ArrowUpLeft size={15} />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
