import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Savannah 3.0 | ctrl+love",
  description: "A short, passwordless conversation with Savannah, ctrl+love’s AI meeting companion.",
};

const guestUrl = "https://savannah-meeting-companion.lovable.app/guest";

export default function Savannah3Page() {
  return (
    <main id="main-content" style={{ background: "#fff", color: "#111", minHeight: "100svh", display: "flex", flexDirection: "column", padding: "env(safe-area-inset-top) 0 env(safe-area-inset-bottom)" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px 20px", padding: "12px 20px", borderBottom: "1px solid #111" }}>
        <Link href="/" style={{ fontSize: 22, fontWeight: 900, color: "#111", textDecoration: "none", lineHeight: "44px" }}>ctrl+love</Link>
        <a href={guestUrl} style={{ color: "#111", fontSize: 16, fontWeight: 600, lineHeight: "44px" }}>Open Savannah full screen ↗</a>
      </header>
      <iframe
        title="Savannah 3.0 — guest conversation"
        src={guestUrl + "?embed=1"}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads"
        allow="clipboard-write"
        referrerPolicy="strict-origin-when-cross-origin"
        style={{ display: "block", width: "100%", height: "calc(100dvh - 74px)", minHeight: "500px", flex: "1", border: 0 }}
      />
    </main>
  );
}
