"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Cloud, Download, LogIn, LogOut, RefreshCw, Trash2, Upload } from "lucide-react";
import { setLiveContext } from "@/lib/ai-context";
import { authClient } from "@/lib/auth-client";
import { exportAll, importAll, setAuthSyncEnabled, setPrefs, syncNow, useClients, useHydrated, useOrders, usePrefs, useSyncStatus } from "@/lib/store";

const SEAMS = [
  { v: 0.375, label: "⅜″ (1 cm)" },
  { v: 0.5, label: "½″ (1.3 cm)" },
  { v: 0.625, label: "⅝″ (1.6 cm)" },
  { v: 1, label: "1″ (2.5 cm)" },
];
const WIDTHS = [36, 45, 60];

export default function SettingsPage() {
  const prefs = usePrefs();
  const clients = useClients();
  const orders = useOrders();
  const hydrated = useHydrated();
  const { status: syncStatus } = useSyncStatus();
  const { data: session } = authClient.useSession();
  const fileRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setLiveContext({ page: "settings", activeClient: null, pattern: null });
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const downloadBackup = () => {
    const json = exportAll();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `obioma-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash("Backup downloaded");
  };

  const handleImport = async (file?: File) => {
    if (!file) return;
    try {
      const text = await file.text();
      const { clients: cCount, orders: oCount } = importAll(text);
      flash(`Restored ${cCount} clients and ${oCount} orders`);
    } catch {
      flash("Could not read that backup file");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const manualSync = async () => {
    const ok = await syncNow();
    flash(ok ? "Workshop synced to cloud" : "Sync could not reach the server");
  };

  const clearDevice = () => {
    if (!window.confirm("Remove all local clients and orders from this browser? Download a backup first if you are not signed in.")) return;
    window.localStorage.removeItem("obioma.clients.v1");
    window.localStorage.removeItem("obioma.orders.v1");
    window.location.reload();
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="sub">Workshop identity, cloud sync, drafting defaults and backups</p>
        </div>
      </header>

      <div style={{ display: "grid", gap: 16, maxWidth: 720 }}>
        <section className="card">
          <div className="card-head">
            <h2>Account and cloud sync</h2>
            <span className="meta">
              {session?.user ? (syncStatus === "syncing" ? "Syncing…" : "Connected to Postgres") : "Not signed in"}
            </span>
          </div>
          <div className="card-pad" style={{ display: "grid", gap: 16 }}>
            {session?.user ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{session.user.name}</div>
                    <div className="mono" style={{ fontSize: 13, color: "var(--text-3)" }}>
                      {session.user.email}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={manualSync} disabled={syncStatus === "syncing"}>
                      <RefreshCw size={14} strokeWidth={1.5} />
                      Sync now
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        await authClient.signOut();
                        setAuthSyncEnabled(false);
                        flash("Signed out");
                      }}
                    >
                      <LogOut size={14} strokeWidth={1.5} />
                      Sign out
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <p style={{ fontSize: 14, color: "var(--text-2)" }}>
                  Sign in or create a free workshop account so your clients, orders and Master Cutter history sync safely across your phone and workshop laptop.
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Link href="/sign-up" className="btn btn-primary btn-sm">
                    <Cloud size={14} strokeWidth={1.5} />
                    Create workshop account
                  </Link>
                  <Link href="/sign-in" className="btn btn-secondary btn-sm">
                    <LogIn size={14} strokeWidth={1.5} />
                    Sign in
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Workshop profile</h2>
          </div>
          <div className="card-pad form-grid">
            <div className="field">
              <label htmlFor="ws-name">Workshop or brand name</label>
              <input
                id="ws-name"
                className="input"
                placeholder="Chidi Bespoke"
                value={prefs.workshopName}
                onChange={(e) => setPrefs({ workshopName: e.target.value })}
              />
              <span className="hint">Shown on WhatsApp order receipts</span>
            </div>
            <div className="field">
              <label htmlFor="ws-city">City or market area</label>
              <input
                id="ws-city"
                className="input"
                placeholder="Yaba, Lagos"
                value={prefs.city}
                onChange={(e) => setPrefs({ city: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="ws-phone">Workshop phone</label>
              <input
                id="ws-phone"
                className="input mono"
                placeholder="2348030000000"
                value={prefs.phone}
                onChange={(e) => setPrefs({ phone: e.target.value })}
              />
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Drafting defaults</h2>
          </div>
          <div className="card-pad form-grid">
            <div className="field">
              <label>Measurement unit</label>
              <div className="segmented" role="group" aria-label="Unit">
                <button type="button" aria-pressed={prefs.unit === "in"} onClick={() => setPrefs({ unit: "in" })}>
                  Inches
                </button>
                <button type="button" aria-pressed={prefs.unit === "cm"} onClick={() => setPrefs({ unit: "cm" })}>
                  Centimetres
                </button>
              </div>
              <span className="hint">Existing clients convert automatically</span>
            </div>

            <div className="field">
              <label htmlFor="def-seam">Seam allowance</label>
              <select
                id="def-seam"
                className="select"
                value={prefs.seam}
                onChange={(e) => setPrefs({ seam: Number(e.target.value) })}
              >
                {SEAMS.map((s) => (
                  <option key={s.v} value={s.v}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="def-width">Default fabric width</label>
              <select
                id="def-width"
                className="select"
                value={prefs.fabricWidth}
                onChange={(e) => setPrefs({ fabricWidth: Number(e.target.value) })}
              >
                {WIDTHS.map((w) => (
                  <option key={w} value={w}>
                    {w}″ ({Math.round(w * 2.54)} cm)
                  </option>
                ))}
              </select>
              <span className="hint">Most Ankara wax prints are 45″ wide; cashmere is 60″</span>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Offline backup file</h2>
            <span className="meta mono">{hydrated ? `${clients.length} clients · ${orders.length} orders` : "—"}</span>
          </div>
          <div className="card-pad" style={{ display: "grid", gap: 16 }}>
            <p style={{ fontSize: 14, color: "var(--text-2)" }}>
              Export a spare JSON copy of your entire client and order book at any time, or restore one from another device.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-secondary" onClick={downloadBackup}>
                <Download size={16} strokeWidth={1.5} />
                Export backup
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
                <Upload size={16} strokeWidth={1.5} />
                Restore from file
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => handleImport(e.target.files?.[0])}
              />
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Local browser data</h2>
          </div>
          <div className="card-pad" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div style={{ fontSize: 14, color: "var(--text-2)" }}>
              Read our <Link href="/privacy" className="link">privacy note</Link>, or clear local cache from this browser.
            </div>
            <button type="button" className="btn btn-danger btn-sm" onClick={clearDevice}>
              <Trash2 size={14} strokeWidth={1.5} />
              Clear local cache
            </button>
          </div>
        </section>
      </div>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
