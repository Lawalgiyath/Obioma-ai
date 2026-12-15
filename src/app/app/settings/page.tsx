"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Download, Trash2, Upload } from "lucide-react";
import { exportAll, importAll, setPrefs, useClients, useHydrated, usePrefs } from "@/lib/store";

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
  const hydrated = useHydrated();
  const fileRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<string | null>(null);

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
    a.download = `obioma-clients-${new Date().toISOString().slice(0, 10)}.json`;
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
      const count = importAll(text);
      flash(`Restored ${count} ${count === 1 ? "client" : "clients"}`);
    } catch {
      flash("Could not read that backup file");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const clearDevice = () => {
    if (!window.confirm("Remove all saved clients from this device? Download a backup first if you need them.")) return;
    window.localStorage.removeItem("obioma.clients.v1");
    window.location.reload();
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="sub">Defaults for new patterns, and backups for your client book</p>
        </div>
      </header>

      <div style={{ display: "grid", gap: 16, maxWidth: 720 }}>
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
              <span className="hint">Most Ankara wax prints are 45″ wide</span>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Client book backup</h2>
            <span className="meta mono">{hydrated ? `${clients.length} saved` : "—"}</span>
          </div>
          <div className="card-pad" style={{ display: "grid", gap: 16 }}>
            <p style={{ fontSize: 14, color: "var(--text-2)" }}>
              Your measurements live on this device so they work without mobile data. Export a JSON copy whenever you change phones or want a spare copy in WhatsApp or Drive.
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
            <h2>Cloud credits</h2>
            <span className="meta mono">{hydrated ? `${prefs.credits} left` : "—"}</span>
          </div>
          <div className="card-pad" style={{ display: "grid", gap: 8 }}>
            <p style={{ fontSize: 14, color: "var(--text-2)" }}>
              Pattern drafting, yardage layout and the client book stay free with no limits. Cloud cloth simulation and background removal will include 5 free credits each month, with local Naira top-up packs via Paystack and Flutterwave once beta opens.
            </p>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Data on this device</h2>
          </div>
          <div className="card-pad" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div style={{ fontSize: 14, color: "var(--text-2)" }}>
              Read our <Link href="/privacy" className="link">privacy note</Link>, or clear local measurements from this browser.
            </div>
            <button type="button" className="btn btn-danger btn-sm" onClick={clearDevice}>
              <Trash2 size={14} strokeWidth={1.5} />
              Clear device data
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
