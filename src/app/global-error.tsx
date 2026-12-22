"use client";
// Last-resort boundary: renders its own document when the root layout itself fails.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="fa" dir="rtl">
      <body
        style={{
          margin: 0,
          fontFamily: "Tahoma, sans-serif",
          background: "#f5f7fa",
          color: "#202b39",
          display: "grid",
          placeItems: "center",
          minHeight: "100vh",
          textAlign: "center",
        }}
      >
        <main style={{ padding: 24 }}>
          <p style={{ fontFamily: "monospace", color: "#2957dd" }}>kara / ERROR</p>
          <h1 style={{ fontSize: 26 }}>مشکلی در بارگذاری سایت پیش آمد.</h1>
          <p style={{ color: "#697382" }}>لطفاً چند لحظه بعد دوباره تلاش کنید.</p>
          <button
            onClick={reset}
            style={{
              background: "#2957dd",
              color: "#fff",
              border: 0,
              borderRadius: 5,
              padding: "10px 22px",
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            تلاش دوباره
          </button>
        </main>
      </body>
    </html>
  );
}
