"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/Brand";
import { authClient } from "@/lib/auth-client";
import { setPrefs } from "@/lib/store";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [workshopName, setWorkshopName] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim()) {
      setError("Enter your name and email address");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setBusy(true);
    try {
      const res = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        callbackURL: "/app",
        fetchOptions: {
          body: {
            workshopName: workshopName.trim(),
            city: city.trim(),
            phone: phone.trim(),
          },
        },
      });
      if (res.error) {
        setError(res.error.message || "Could not create account");
        setBusy(false);
        return;
      }
      setPrefs(
        {
          workshopName: workshopName.trim() || `${name.trim()}'s Workshop`,
          city: city.trim(),
          phone: phone.trim(),
        },
        false,
      );
      router.push("/app");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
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
                className="input"
                autoComplete="name"
                placeholder="Chidi Okafor"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="workshop">Workshop or brand name</label>
              <input
                id="workshop"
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
              autoComplete="new-password"
              placeholder="At least 8 characters"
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
