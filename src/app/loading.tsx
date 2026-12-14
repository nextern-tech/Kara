export default function Loading() {
  return (
    <section className="shell skeleton-page" role="status" aria-label="در حال بارگذاری">
      <div className="skeleton sk-line w-40" />
      <div className="skeleton sk-title" />
      <div className="skeleton sk-line w-70" />
      <div className="skeleton-grid">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton sk-card" />
        ))}
      </div>
    </section>
  );
}
