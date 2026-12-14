export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // Escape "<" so user-controlled strings cannot terminate the script element early.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
