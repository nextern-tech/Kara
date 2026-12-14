"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpLeft, Plus, X } from "lucide-react";

const layers = [
  {
    id: "01",
    name: "لایه طراحی",
    text: "ساختاری دقیق، از اولین نقشه تا آخرین جزئیات.",
    href: "/services/software",
    linkLabel: "توسعه نرم‌افزار",
  },
  {
    id: "02",
    name: "هسته فناوری",
    text: "قلب پردازشی راهکار، با معماری ماژولار و مقیاس‌پذیر.",
    href: "/services/intelligence",
    linkLabel: "هوش مصنوعی و داده",
  },
  {
    id: "03",
    name: "زیرساخت پایدار",
    text: "پایه‌ای قابل اتکا برای توسعه و رشد کسب‌وکار.",
    href: "/services/infrastructure",
    linkLabel: "مهندسی زیرساخت",
  },
];

export function HeroFigure() {
  const [layer, setLayer] = useState<number | null>(null);
  return (
    <figure className="hero-figure" dir="ltr" aria-label="نمای بازشده معماری ماژولار اونیکس">
      <div className="figure-index">
        <span className="figure-index-line" />
        FIG. 01 <span>/</span> SYSTEM ARCHITECTURE
      </div>
      <div className="model-area">
        <Image
          className="module-image"
          src="/images/onyx-module-render.avif"
          alt="نمای سه‌بعدی بازشده‌ی یک ماژول مهندسی با لایه‌های آلومینیوم، شیشه و هسته آبی کبالت"
          width={640}
          height={640}
          priority
          sizes="(max-width: 650px) 82vw, 46vw"
        />
        {layers.map((l, i) => (
          <button
            type="button"
            key={l.id}
            aria-expanded={layer === i}
            aria-label={`معرفی ${l.name}`}
            className={`blueprint-pin pin-${i} ${layer === i ? "chosen" : ""}`}
            onClick={() => setLayer(layer === i ? null : i)}
          >
            <span>{l.id}</span>
            <Plus size={9} />
          </button>
        ))}
      </div>
      <div className="figure-base">
        <svg viewBox="0 0 52 45" width="44" height="39" aria-hidden="true">
          <g stroke="#8EA0BA" fill="none" strokeWidth="1">
            <path d="M24 27V5m0 22L5 36m19-9 19 10" />
            <path d="m22 8 2-3 2 3M9 36H5l1-4m32 4 5 1-2-4" />
          </g>
          <g fontSize="6" fill="#73849C" fontFamily="monospace">
            <text x="22" y="4">
              Z
            </text>
            <text x="0" y="40">
              X
            </text>
            <text x="45" y="40">
              Y
            </text>
          </g>
        </svg>
        <span className="figure-scale">
          <i />
          ISO VIEW <b>1:12</b>
        </span>
      </div>
      {layer !== null && (
        <div className="layer-note" dir="rtl" role="status">
          <button aria-label="بستن توضیح لایه" onClick={() => setLayer(null)}>
            <X size={13} />
          </button>
          <strong>{layers[layer].name}</strong>
          <p>{layers[layer].text}</p>
          <Link className="layer-link" href={layers[layer].href}>
            {layers[layer].linkLabel}
            <ArrowUpLeft size={12} />
          </Link>
        </div>
      )}
    </figure>
  );
}
