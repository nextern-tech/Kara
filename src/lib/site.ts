// Centralized, environment-driven site identity. No invented phone numbers or unowned emails.
export const siteConfig = {
  name: process.env.NEXT_PUBLIC_SITE_NAME?.trim() || "اونیکس",
  legalName: process.env.NEXT_PUBLIC_COMPANY_LEGAL_NAME?.trim() || "گروه مهندسی و فناوری اونیکس",
  englishName: "ONYX GROUP",
  creator: "Nextern",
  tagline: "مهندسی امروز، زیرساخت فردا.",
  description:
    "گروه مهندسی و فناوری اونیکس؛ طراحی زیرساخت، توسعه نرم‌افزار، مهندسی داده و مشاوره فناوری با تمرکز بر معماری مستند، امنیت و تحویل قابل سنجش.",
  // Only expose direct contact channels when explicitly configured by the operator.
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "",
  contactPhone: process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "",
  location: process.env.NEXT_PUBLIC_COMPANY_LOCATION?.trim() || "ایران",
  origin: process.env.APP_ORIGIN?.trim() || "",
  copyrightYear: new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(new Date()),
} as const;
