import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const origin = process.env.APP_ORIGIN;
  // A preview and its example content should not be indexed as a real company.
  if (!origin) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/account", "/admin", "/api/", "/login", "/register", "/forgot-password", "/track", "/search"],
    },
    sitemap: new URL("/sitemap.xml", origin).href,
  };
}
