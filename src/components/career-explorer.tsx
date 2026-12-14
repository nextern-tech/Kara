"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpLeft, Briefcase, MapPin } from "lucide-react";
import { jobs } from "@/lib/content";
import { faNumber } from "@/lib/catalog";

export function CareerExplorer() {
  const [team, setTeam] = useState("همه");
  const teams = ["همه", ...new Set(jobs.map((j) => j.team))];
  const filtered = useMemo(() => (team === "همه" ? jobs : jobs.filter((j) => j.team === team)), [team]);

  return (
    <>
      <div className="portfolio-tools career-tools">
        <div className="filter-tabs" aria-label="فیلتر تیم">
          {teams.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={team === t}
              className={team === t ? "selected" : ""}
              onClick={() => setTeam(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="results-count" role="status">
          {faNumber(filtered.length)} موقعیت شغلی
        </span>
      </div>
      <div className="job-list">
        {filtered.map((j) => (
          <Link key={j.id} href={`/careers/${j.id}`} className="job-row">
            <div>
              <span className="job-team">{j.team}</span>
              <h3>{j.title}</h3>
              <p>{j.summary}</p>
            </div>
            <div className="job-meta">
              <span>
                <Briefcase size={14} />
                {j.type}
              </span>
              <span>
                <MapPin size={14} />
                {j.location}
              </span>
              <ArrowUpLeft size={17} className="job-arrow" />
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
