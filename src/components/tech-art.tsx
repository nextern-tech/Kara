import type { ServiceId } from "@/lib/catalog";
export function TechArt({ type }: { type: ServiceId }) {
  return (
    <svg
      className="tech-art"
      viewBox="0 0 88 76"
      fill="none"
      stroke="#2F58C4"
      strokeWidth="1.35"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <g stroke="#B3C8EF" strokeWidth=".7" strokeDasharray="2.5 3">
        <path d="M4 55 47 31l36 21M12 65l41-23M45 4v65" />
      </g>
      {type === "infrastructure" ? (
        <>
          <path d="m13 43 30-17 32 18-30 18Z" fill="#E6EDFC" />
          <path d="m13 43 32 19v8L13 51Z" fill="#D5E3FC" />
          <path d="m45 62 30-18v8L45 70Z" fill="#ECF2FF" />
          <path d="m13 30 30-17 32 18-30 18Z" fill="#F0F5FF" />
          <path d="m13 30 32 19v8L13 38Z" fill="#DEE9FD" />
          <path d="m45 49 30-18v8L45 57Z" fill="#E8F0FF" />
          <path d="m13 17 30-16 32 17-30 18Z" fill="#F5F8FF" />
          <path d="m13 17 32 19v8L13 25Z" fill="#D5E3FC" />
          <path d="m45 36 30-18v8L45 44Z" fill="#F1F5FF" />
          <path d="m22 19 18-10m-12 14 18-10m7 22 13-8m-13 22 13-8m-13 21 13-8" strokeWidth="1" />
          <g fill="#2F58C4" stroke="none">
            <circle cx="19" cy="23" r="1.3" />
            <circle cx="19" cy="36" r="1.3" />
            <circle cx="19" cy="49" r="1.3" />
          </g>
        </>
      ) : type === "software" ? (
        <>
          <path d="m8 52 28-16 45 26-27 12Z" fill="#E6EDFC" />
          <path d="M21 12 60 34v33L21 45Z" fill="#E3ECFF" />
          <path d="m21 12 7-4 39 23-7 3Z" fill="#F2F6FF" />
          <path d="m60 34 7-3v32l-7 4Z" fill="#CDDEFF" />
          <path d="m21 20 39 22" />
          <path d="m26 16.5 1 .6m3 1.7 1 .6m3 1.6 1 .7" strokeWidth="2" />
          <path d="m34 31-5 1 5 6m13 1 5 6-5 1m-6-13-3 12" strokeWidth="1.8" />
          <path d="m16 56 27 16m23-6 7-4" />
          <path d="M13 17v28l5 3m52-21 5 3v16" stroke="#8CA8DE" />
        </>
      ) : type === "intelligence" ? (
        <>
          <path d="m15 36 29-17 29 17-29 18Z" fill="#DDE8FD" />
          <path d="m15 36 29 18v7L15 44Z" fill="#CBDDFC" />
          <path d="m44 54 29-18v8L44 61Z" fill="#EAF1FF" />
          <path d="m24 33 20-12 20 12-20 12Z" fill="#F4F7FF" />
          <path d="m24 33 20 12v5L24 38Zm20 12 20-12v5L44 50Z" fill="#DFE9FD" />
          <g strokeWidth="1.5">
            <path d="m22 31-9-5v-7m18 7-9-5v-8m18 7-8-5V9m20 14 8-5v-7m0 17 9-5v-6m-1 15 11-6v-6M20 47l-11 7v6m20-8-11 7v6m20-8-11 7v6m25-13 11 6v7m-2-18 11 6v7m-2-18 10 6v6" />
          </g>
          <g fill="#EDF3FF">
            <circle cx="13" cy="17" r="2" />
            <circle cx="22" cy="11" r="2" />
            <circle cx="32" cy="7" r="2" />
            <circle cx="60" cy="9" r="2" />
            <circle cx="69" cy="15" r="2" />
            <circle cx="79" cy="18" r="2" />
          </g>
          <path d="m38 31 6-4 8 5-8 5Z" fill="#92B1F5" />
        </>
      ) : (
        <>
          <path d="m8 48 31-19 40 22-32 20Z" fill="#E5EEFE" />
          <path d="m8 48 39 23v4L8 52Zm39 23 32-20v4L47 75Z" fill="#D4E3FF" />
          <path d="m21 50 9-6 9 5 12-7 12 7m-33 6 7-4m1 9 6-4" stroke="#88A8E5" />
          <path d="m29 41 9-5v11l-9 5Z" fill="#C8DCFF" />
          <path d="m29 41-5-3v11l5 3Zm-5-3 9-5 5 3-9 5Z" fill="#E6EFFF" />
          <path d="m44 30 9-5v25l-9 5Z" fill="#CFDFFF" />
          <path d="m44 30-5-3v25l5 3Zm-5-3 9-5 5 3-9 5Z" fill="#EDF3FF" />
          <path d="m59 18 9-5v40l-9 5Z" fill="#BFD4FF" />
          <path d="m59 18-5-3v40l5 3Zm-5-3 9-5 5 3-9 5Z" fill="#EFF5FF" />
          <path d="m16 32 12-14 10 3L56 3m-8 1 8-1-1 8" strokeWidth="1.8" />
        </>
      )}
    </svg>
  );
}
