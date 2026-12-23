"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="tr">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0, padding: 24, textAlign: "center" }}>
        <div>
          <h1 style={{ fontSize: 24 }}>Uygulama yüklenemedi</h1>
          <p style={{ color: "#666" }}>Sayfayı yenilemeyi dene. İlerlemen cihazında saklanıyor.</p>
          <button onClick={reset} style={{ padding: "12px 20px", fontSize: 16, borderRadius: 10, border: "1px solid #999", background: "#fff" }}>
            Yeniden dene
          </button>
        </div>
      </body>
    </html>
  );
}
