"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/Brand";

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Enter your email and password");
      return;
    }
    setBusy(true);
    setStatus("Signing in…");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);

    try {
      const res = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          email: cleanEmail,
          password,
          callbackURL: "/app",
        }),
      });
      clearTimeout(timer);

      let data: { message?: string } | null = null;
      try {
        data = (await res.json()) as { message?: string };
      } catch {
        data = null;
      }

      if (!res.ok) {
        setStatus(null);
        setError(data?.message || "Email or password did not match");
        setBusy(false);
        return;
      }

      setStatus("Signed in. Opening your workshop…");
      window.location.assign("/app");
    } catch (err) {
      clearTimeout(timer);
      setStatus(null);
      const isTimeout = err instanceof DOMException && err.name === "AbortError";
      setError(
        isTimeout
          ? "The server took too long to respond. Please try again."
          : "Could not reach the server. Check your internet connection and try again.",
      );
      setBusy(false);
    }
  };

  return (
    <main id="main" className="auth-shell">
      <div className="auth-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
          <Link href="/" aria-label="Obioma home">
            <Brand />
          </Link>
          <Link href="/app" className="btn btn-ghost btn-sm">
            <ArrowLeft size={14} strokeWidth={1.5} />
            Continue offline
          </Link>
        </div>

        <h1 style={{ fontSize: 28, lineHeight: 1.15, letterSpacing: "-0.02em" }}>Sign in to your workshop</h1>
        <p style={{ marginTop: 8, fontSize: 14, color: "var(--text-2)" }}>
          Sync your client measurements, orders and Master Cutter history across your phone and laptop.
        </p>

        <form onSubmit={onSubmit} style={{ display: "grid", gap: 16, marginTop: 28 }} noValidate>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              autoComplete="email"
              placeholder="you@workshop.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              className="input"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <div className="notice" role="alert" style={{ background: "rgba(220,38,38,0.08)", color: "var(--negative)" }}>
              {error}
            </div>
          )}

          {status && !error && (
            <div className="notice info" role="status">
              {status}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg" disabled={busy} style={{ width: "100%", marginTop: 4 }}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p style={{ marginTop: 24, fontSize: 14, color: "var(--text-2)", textAlign: "center" }}>
          New to Obioma?{" "}
          <Link href="/sign-up" className="link">
            Create a workshop account
          </Link>
        </p>
      </div>
    </main>
  );
}
