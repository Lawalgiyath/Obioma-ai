"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/Brand";
import { authClient } from "@/lib/auth-client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password");
      return;
    }
    setBusy(true);
    try {
      const res = await authClient.signIn.email({
        email: email.trim(),
        password,
        callbackURL: "/app",
      });
      if (res.error) {
        setError(res.error.message || "Email or password did not match");
        setBusy(false);
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Could not sign in right now. Check your connection and try again.");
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
              type="email"
              className="input"
              autoComplete="email"
              placeholder="you@workshop.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="notice" role="alert" style={{ background: "rgba(220,38,38,0.07)", color: "var(--negative)" }}>
              {error}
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
