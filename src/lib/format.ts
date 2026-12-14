export const faNumber = (value: number) => new Intl.NumberFormat("fa-IR").format(value);

export const faDate = (value: Date | string) =>
  new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));

export const faDateTime = (value: Date | string) =>
  new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

// Normalize Arabic variants and zero-width non-joiners for consistent Persian search.
export const normalizePersian = (s: string) =>
  s
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Compute truthful reading time from actual text length (~180 Persian words/min).
export function estimateReadTime(paragraphs: readonly string[]): string {
  const words = paragraphs.join(" ").trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return `${faNumber(minutes)} دقیقه`;
}

// Guard against open-redirect vulnerabilities: accept only single-slash relative paths.
export function safeRedirectPath(raw: string | null | undefined, fallback = "/account"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\") || /[\r\n]/.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

// Escape untrusted text before placing it inside HTML email templates.
export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Safely escape LIKE/ILIKE wildcard characters.
export const escapeLike = (raw: string) => raw.replace(/[%_\\]/g, (m) => `\\${m}`);
