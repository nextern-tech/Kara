import type { NextConfig } from "next";

const appOrigin = process.env.APP_ORIGIN?.trim() || "";
const isHttpsOrigin = appOrigin.startsWith("https://");
// Only lock frame-ancestors when explicitly configured (or deployed on a dedicated APP_ORIGIN),
// so embedded sandbox previews continue to render cleanly.
const frameAncestors = process.env.FRAME_ANCESTORS?.trim() || (appOrigin ? "'self'" : "");

// React uses eval() only in development (callstack reconstruction), so grant
// 'unsafe-eval' for dev without weakening the production CSP.
const isDev = process.env.NODE_ENV !== "production";
const scriptSrc = isDev
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
  : "script-src 'self' 'unsafe-inline'";

const csp = [
  "default-src 'self'",
  scriptSrc,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(frameAncestors ? [`frame-ancestors ${frameAncestors}`] : []),
  ...(isHttpsOrigin ? ["upgrade-insecure-requests"] : []),
].join("; ");

const staticCache = { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" };
const noStore = { key: "Cache-Control", value: "private, no-store, max-age=0" };

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Styles ship inside the HTML so the first paint never depends on a separate CSS request.
  experimental: { inlineCss: true },
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 604800 },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          ...(isHttpsOrigin
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
            : []),
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
        ],
      },
      // Sensitive routes: never cache and never leak URL tokens (e.g. password reset) via Referer.
      {
        source: "/account/:path*",
        headers: [noStore, { key: "Referrer-Policy", value: "no-referrer" }],
      },
      {
        source: "/admin/:path*",
        headers: [noStore, { key: "Referrer-Policy", value: "no-referrer" }],
      },
      {
        source: "/api/:path*",
        headers: [noStore, { key: "Cross-Origin-Resource-Policy", value: "same-origin" }],
      },
      { source: "/images/:path*", headers: [staticCache] },
      { source: "/fonts/:path*", headers: [staticCache] },
      { source: "/mark.svg", headers: [staticCache] },
    ];
  },
};

export default nextConfig;
