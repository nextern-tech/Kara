import type { MetadataRoute } from "next";
import { services, projects } from "@/lib/catalog";
import { insights, jobs } from "@/lib/content";
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.APP_ORIGIN;
  if (!origin) return [];
  const paths = [
    "/",
    "/about",
    "/services",
    "/projects",
    "/contact",
    "/privacy",
    ...services.map((s) => `/services/${s.id}`),
    ...projects.map((p) => `/projects/${p.id}`),
    "/insights",
    ...insights.map((a) => `/insights/${a.id}`),
    "/careers",
    ...jobs.map((j) => `/careers/${j.id}`),
    "/terms",
    "/team",
    "/faq",
    "/consultation",
    "/engagement",
  ];
  return paths.map((path) => ({
    url: new URL(path, origin).href,
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : path === "/privacy" ? 0.3 : 0.7,
  }));
}
