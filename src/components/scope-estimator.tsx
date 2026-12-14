"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock3, Layers, Users } from "lucide-react";
import type { ServiceId } from "@/lib/catalog";

const domains: { id: ServiceId; label: string; weeks: [number, number]; role: string; output: string }[] = [
  {
    id: "infrastructure",
    label: "مهندسی زیرساخت",
    weeks: [4, 10],
    role: "معمار زیرساخت و مهندس DevOps",
    output: "سند معماری، مخزن IaC، پایش و Runbook",
  },
  {
    id: "software",
    label: "توسعه نرم‌افزار",
    weeks: [6, 14],
    role: "معمار نرم‌افزار، مهندسان بک‌اند/فرانت‌اند و طراح محصول",
    output: "کد منبع، مهاجرت‌ها، آزمون خودکار و مستندات",
  },
  {
    id: "intelligence",
    label: "هوش مصنوعی و داده",
    weeks: [4, 9],
    role: "مهندس داده و متخصص یادگیری ماشین",
    output: "خط لوله داده، گزارش ارزیابی مدل و داشبورد",
  },
  {
    id: "consulting",
    label: "مشاوره فناوری",
    weeks: [2, 5],
    role: "معمار راهکار و مشاور فنی",
    output: "گزارش ممیزی، ماتریس ریسک و نقشه راه",
  },
];

const scales = [
  { id: "starter", label: "نسخه اولیه (MVP)", factor: 0.75, teamSize: "۲ تا ۳ متخصص" },
  { id: "growth", label: "سازمانی استاندارد", factor: 1, teamSize: "۳ تا ۵ متخصص" },
  { id: "enterprise", label: "مقیاس گسترده", factor: 1.45, teamSize: "۵ تا ۷ متخصص" },
] as const;

const urgencies = [
  { id: "standard", label: "زمان‌بندی متعادل", factor: 1, note: "روند استاندارد با چرخه‌های بازبینی منظم." },
  {
    id: "fast",
    label: "اجرای تسریع‌شده",
    factor: 0.85,
    note: "نیازمند موازی‌سازی ظرفیت تیم یا تمرکز بر محدوده هسته‌ای است.",
  },
] as const;

const fmt = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

export function ScopeEstimator() {
  const [domainId, setDomainId] = useState<ServiceId>("software");
  const [scaleId, setScaleId] = useState<(typeof scales)[number]["id"]>("growth");
  const [urgencyId, setUrgencyId] = useState<(typeof urgencies)[number]["id"]>("standard");

  const estimate = useMemo(() => {
    const d = domains.find((x) => x.id === domainId)!;
    const s = scales.find((x) => x.id === scaleId)!;
    const u = urgencies.find((x) => x.id === urgencyId)!;
    const min = Math.max(2, Math.round(d.weeks[0] * s.factor * u.factor));
    const max = Math.max(min + 1, Math.round(d.weeks[1] * s.factor * u.factor));
    const range = `${fmt(min)} تا ${fmt(max)} هفته`;
    const summary = `حوزه: ${d.label} | مقیاس: ${s.label} | سرعت: ${u.label} (برآورد اولیه غیرقراردادی: ${range})`;
    return { d, s, u, range, summary };
  }, [domainId, scaleId, urgencyId]);

  return (
    <section className="estimator" aria-labelledby="estimator-title">
      <div className="estimator-controls">
        <div className="estimator-head">
          <span className="mono" dir="ltr">
            SCOPE ESTIMATOR
          </span>
          <h2 id="estimator-title">برآوردگر اولیه محدوده و زمان</h2>
          <p>
            این محاسبه‌گر بر پایه یک الگوی ساده، بازه‌ای تخمینی و غیرقراردادی نشان می‌دهد. زمان‌بندی و هزینه نهایی پس از
            جلسه شناخت مشخص می‌شود.
          </p>
        </div>

        <div className="est-group">
          <span>۱. حوزه تخصصی</span>
          <div className="est-pills">
            {domains.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={domainId === d.id}
                className={domainId === d.id ? "selected" : ""}
                onClick={() => setDomainId(d.id)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="est-group">
          <span>۲. مقیاس پروژه</span>
          <div className="est-pills">
            {scales.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={scaleId === s.id}
                className={scaleId === s.id ? "selected" : ""}
                onClick={() => setScaleId(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="est-group">
          <span>۳. سرعت تحویل</span>
          <div className="est-pills">
            {urgencies.map((u) => (
              <button
                key={u.id}
                type="button"
                aria-pressed={urgencyId === u.id}
                className={urgencyId === u.id ? "selected" : ""}
                onClick={() => setUrgencyId(u.id)}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <aside className="estimator-result" aria-live="polite">
        <span className="mono" dir="ltr">
          INDICATIVE PLAN
        </span>
        <h3>خلاصه برآورد اولیه</h3>
        <div className="est-metrics">
          <div>
            <Clock3 size={16} />
            <span>بازه زمانی تخمینی</span>
            <strong>{estimate.range}</strong>
          </div>
          <div>
            <Users size={16} />
            <span>ظرفیت تیم پیشنهادی</span>
            <strong>{estimate.s.teamSize}</strong>
          </div>
          <div>
            <Layers size={16} />
            <span>نقش‌های کلیدی</span>
            <strong>{estimate.d.role}</strong>
          </div>
          <div>
            <CheckCircle2 size={16} />
            <span>خروجی‌های معمول</span>
            <strong>{estimate.d.output}</strong>
          </div>
        </div>
        <p className="est-note">{estimate.u.note}</p>
        <Link
          className="button primary full"
          href={`/consultation?service=${estimate.d.id}&summary=${encodeURIComponent(estimate.summary)}`}
        >
          ثبت درخواست با این مشخصات
          <ArrowLeft size={15} />
        </Link>
      </aside>
    </section>
  );
}
