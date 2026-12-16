"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/Brand";
import { setPrefs } from "@/lib/store";

export default function SignUpPage() {
  const [name, setName] = useState("");
  const [workshopName, setWorkshopName] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setError("Enter your name");
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a valid email address");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setBusy(true);
    setStatus("Creating your workshop account…");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);

    try {
      const res = await fetch("/api/auth/sign-up/email", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password,
          workshopName: workshopName.trim(),
          city: city.trim(),
          phone: phone.trim(),
          callbackURL: "/app",
        }),
      });
      clearTimeout(timer);

      let data: { message?: string; code?: string; user?: { id?: string } } | null = null;
      try {
        data = (await res.json()) as { message?: string; code?: string; user?: { id?: string } };
      } catch {
        data = null;
      }

      if (!res.ok) {
        setStatus(null);
        setError(data?.message || `Could not create account (error ${res.status})`);
        setBusy(false);
        return;
      }

      setPrefs(
        {
          workshopName: workshopName.trim() || `${cleanName}'s Workshop`,
          city: city.trim(),
          phone: phone.trim(),
        },
        false,
      );

      setStatus("Account created. Opening your workshop…");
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
            Try offline first
          </Link>
        </div>

        <h1 style={{ fontSize: 28, lineHeight: 1.15, letterSpacing: "-0.02em" }}>Create your workshop account</h1>
        <p style={{ marginTop: 8, fontSize: 14, color: "var(--text-2)" }}>
          Back up your measurement book to the cloud, track orders and balances, and keep Master Cutter synced on every device.
        </p>

        <form onSubmit={onSubmit} style={{ display: "grid", gap: 16, marginTop: 28 }} noValidate>
          <div className="form-grid" style={{ gap: 12 }}>
            <div className="field">
              <label htmlFor="name">Your name</label>
              <input
                id="name"
                name="name"
                className="input"
                autoComplete="name"
                placeholder="Chidi Okafor"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="workshop">Workshop or brand name</label>
              <input
                id="workshop"
                name="workshopName"
                className="input"
                placeholder="Chidi Bespoke"
                value={workshopName}
                onChange={(e) => setWorkshopName(e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid" style={{ gap: 12 }}>
            <div className="field">
              <label htmlFor="city">City / area</label>
              <input
                id="city"
                name="city"
                className="input"
                placeholder="Yaba, Lagos"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="phone">Workshop WhatsApp</label>
              <input
                id="phone"
                name="phone"
                className="input mono"
                inputMode="tel"
                placeholder="234 803 000 0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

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
              autoComplete="new-password"
              placeholder="At least 8 characters"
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
            {busy ? "Creating account…" : "Create workshop account"}
          </button>
        </form>

        <p style={{ marginTop: 24, fontSize: 14, color: "var(--text-2)", textAlign: "center" }}>
          Already have an account?{" "}
          <Link href="/sign-in" className="link">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
