import { insights } from "@/lib/content";
import { siteConfig } from "@/lib/site";

const escapeXml = (value: string) =>
  value.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export function GET(req: Request) {
  const origin = siteConfig.origin || new URL(req.url).origin;
  const lastBuild = insights.reduce((latest, a) => (a.date > latest ? a.date : latest), insights[0]?.date ?? "");
  const items = insights
    .map((a) => {
      const link = `${origin}/insights/${a.id}`;
      return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(a.excerpt)}</description>
      <category>${escapeXml(a.category)}</category>
      <pubDate>${new Date(`${a.date}T09:00:00.000Z`).toUTCString()}</pubDate>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${siteConfig.name} | بینش‌ها`)}</title>
    <link>${escapeXml(`${origin}/insights`)}</link>
    <description>${escapeXml(siteConfig.description)}</description>
    <language>fa-IR</language>
    <lastBuildDate>${new Date(`${lastBuild}T09:00:00.000Z`).toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${origin}/insights/feed.xml`)}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
