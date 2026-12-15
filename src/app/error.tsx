"use client";

import Link from "next/link";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ maxWidth: 440, textAlign: "center", display: "grid", gap: 12, justifyItems: "center" }}>
        <h1 style={{ fontSize: 26, lineHeight: 1.2 }}>Something went wrong</h1>
        <p style={{ color: "var(--text-2)" }}>
          Your saved client measurements on this device are untouched. Try reloading this view or returning to the workshop.
        </p>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button type="button" className="btn btn-primary" onClick={() => reset()}>
            Try again
          </button>
          <Link href="/app" className="btn btn-secondary">
            Open workshop
          </Link>
        </div>
      </div>
    </main>
  );
}
