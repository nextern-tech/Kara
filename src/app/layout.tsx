import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SessionProvider } from "next-auth/react";
import { DialogMount } from "@/components/dialog-mount";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { JsonLd } from "@/components/json-ld";
import { services } from "@/lib/catalog";
import { siteConfig } from "@/lib/site";

// Only the fields the menu renders are serialized to the client.
const serviceLinks = services.map(({ id, num, title, short }) => ({ id, num, title, short }));

const ogImage = siteConfig.origin
  ? [
      {
        url: "/og/kara-cover.png",
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} | ${siteConfig.tagline}`,
      },
    ]
  : undefined;

const organizationLd = siteConfig.origin
  ? {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${siteConfig.origin}/#organization`,
          name: siteConfig.name,
          legalName: siteConfig.legalName,
          url: siteConfig.origin,
          logo: `${siteConfig.origin}/mark.svg`,
          description: siteConfig.description,
        },
        {
          "@type": "WebSite",
          "@id": `${siteConfig.origin}/#website`,
          url: siteConfig.origin,
          name: siteConfig.name,
          inLanguage: "fa-IR",
          publisher: { "@id": `${siteConfig.origin}/#organization` },
        },
      ],
    }
  : null;

export const metadata: Metadata = {
  ...(siteConfig.origin ? { metadataBase: new URL(siteConfig.origin) } : {}),
  title: { default: `${siteConfig.name} | گروه مهندسی و فناوری`, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.creator }],
  creator: siteConfig.creator,
  icons: { icon: "/mark.svg" },
  openGraph: {
    locale: "fa_IR",
    type: "website",
    siteName: siteConfig.name,
    title: `${siteConfig.name} | ${siteConfig.tagline}`,
    description: siteConfig.description,
    ...(ogImage ? { images: ogImage } : {}),
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} | ${siteConfig.tagline}`,
    description: siteConfig.description,
    ...(ogImage ? { images: ogImage } : {}),
  },
};

export const viewport: Viewport = { themeColor: "#f6f8fb", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <link
          rel="preload"
          href="/fonts/vazirmatn/vazirmatn-arabic-wght-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link rel="alternate" type="application/rss+xml" title={`${siteConfig.name} | بینش‌ها`} href="/insights/feed.xml" />
      </head>
      <body className="antialiased">
        {organizationLd && <JsonLd data={organizationLd} />}
        <SessionProvider>
          <a className="skip-link" href="#main-content">
            رفتن به محتوای اصلی
          </a>
          <Header services={serviceLinks} />
          <main id="main-content">{children}</main>
          <Footer />
          <DialogMount />
        </SessionProvider>
      </body>
    </html>
  );
}
