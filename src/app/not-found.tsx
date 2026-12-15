import Link from "next/link";
import { Brand } from "@/components/Brand";

export default function NotFound() {
  return (
    <main id="main" style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ maxWidth: 420, textAlign: "center", display: "grid", gap: 12, justifyItems: "center" }}>
        <Brand />
        <p className="mono" style={{ fontSize: 12, color: "var(--text-3)", marginTop: 12 }}>
          404
        </p>
        <h1 style={{ fontSize: 28, lineHeight: 1.15 }}>Page not found</h1>
        <p style={{ color: "var(--text-2)" }}>
          That link does not match a page in Obioma. Head back to the cutting table or open your workshop.
        </p>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <Link href="/" className="btn btn-secondary">
            Home
          </Link>
          <Link href="/app" className="btn btn-primary">
            Open workshop
          </Link>
        </div>
      </div>
    </main>
  );
}
