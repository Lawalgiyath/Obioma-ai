"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, MessageCircle, Trash2 } from "lucide-react";
import { deleteClient, getClient, newClientId, saveClient, setPrefs, useHydrated, usePrefs } from "@/lib/store";
import { MEASUREMENT_FIELDS, fromUnit, toUnit, type Client, type MeasurementKey, type Measurements, type Unit } from "@/lib/types";
import { waLink } from "@/lib/format";

type FormVals = Record<MeasurementKey, string>;

function toForm(m: Partial<Measurements>, unit: Unit): FormVals {
  const out = {} as FormVals;
  for (const f of MEASUREMENT_FIELDS) {
    const v = m[f.key];
    out[f.key] = typeof v === "number" ? String(Number(toUnit(v, unit).toFixed(unit === "cm" ? 1 : 2))) : "";
  }
  return out;
}

function Editor({ existing }: { existing?: Client }) {
  const router = useRouter();
  const prefs = usePrefs();
  const [unit, setUnit] = useState<Unit>(prefs.unit);
  const [name, setName] = useState(existing?.full_name ?? "");
  const [phone, setPhone] = useState(existing?.phone_number ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [vals, setVals] = useState<FormVals>(() => toForm(existing?.measurements ?? {}, prefs.unit));
  const [errors, setErrors] = useState<Partial<Record<MeasurementKey | "name", string>>>({});
  const [toast, setToast] = useState<string | null>(null);

  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    const next = {} as FormVals;
    for (const f of MEASUREMENT_FIELDS) {
      const n = parseFloat(vals[f.key]);
      next[f.key] = Number.isFinite(n) ? String(Number(toUnit(fromUnit(n, unit), u).toFixed(u === "cm" ? 1 : 2))) : "";
    }
    setVals(next);
    setUnit(u);
    setPrefs({ unit: u });
  };

  const submit = (then: "stay" | "draft") => {
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = "Enter the client's name";
    const m = {} as Measurements;
    for (const f of MEASUREMENT_FIELDS) {
      const n = parseFloat(vals[f.key]);
      if (!Number.isFinite(n)) {
        errs[f.key] = "Required";
        continue;
      }
      const inches = fromUnit(n, unit);
      if (inches < f.min || inches > f.max) {
        errs[f.key] = `Between ${Math.round(toUnit(f.min, unit))} and ${Math.round(toUnit(f.max, unit))}`;
        continue;
      }
      m[f.key] = Math.round(inches * 100) / 100;
    }
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = document.querySelector<HTMLElement>("[aria-invalid='true']");
      first?.focus();
      return;
    }
    const id = existing?.client_id ?? newClientId();
    saveClient({
      client_id: id,
      full_name: name.trim(),
      phone_number: phone.trim(),
      notes: notes.trim(),
      last_updated: new Date().toISOString(),
      measurements: m,
    });
    if (then === "draft") router.push(`/app/pattern?client=${id}`);
    else {
      setToast("Saved on this device");
      setTimeout(() => setToast(null), 2200);
      if (!existing) router.replace(`/app/client?id=${id}`);
    }
  };

  const unitLabel = unit === "in" ? "in" : "cm";

  return (
    <>
      <header className="page-head">
        <div>
          <Link href="/app/clients" className="btn btn-ghost btn-sm" style={{ marginLeft: -12, marginBottom: 4 }}>
            <ArrowLeft size={16} strokeWidth={1.5} />
            Clients
          </Link>
          <h1>{existing ? existing.full_name : "New client"}</h1>
          {existing && <p className="sub mono">{existing.client_id}</p>}
        </div>
        <div className="page-actions">
          {existing?.phone_number && (
            <a className="btn btn-secondary" href={waLink(existing.phone_number)} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={16} strokeWidth={1.5} />
              WhatsApp
            </a>
          )}
          <button className="btn btn-secondary" onClick={() => submit("stay")}>
            Save
          </button>
          <button className="btn btn-primary" onClick={() => submit("draft")}>
            Save and draft
          </button>
        </div>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit("draft");
        }}
        noValidate
        style={{ display: "grid", gap: 16, maxWidth: 880 }}
      >
        <section className="card">
          <div className="card-head">
            <h2>Client</h2>
          </div>
          <div className="card-pad form-grid">
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
                aria-invalid={errors.name ? true : undefined}
              />
              {errors.name && <span className="err">{errors.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="phone">Phone or WhatsApp</label>
              <input
                id="phone"
                className="input mono"
                inputMode="tel"
                placeholder="234 803 123 4567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                className="textarea"
                placeholder="Style, fabric, collection date"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Measurements</h2>
            <div className="segmented" role="group" aria-label="Unit">
              <button type="button" aria-pressed={unit === "in"} onClick={() => switchUnit("in")}>
                Inches
              </button>
              <button type="button" aria-pressed={unit === "cm"} onClick={() => switchUnit("cm")}>
                Centimetres
              </button>
            </div>
          </div>
          <div className="card-pad form-grid">
            {MEASUREMENT_FIELDS.map((f) => (
              <div className="field" key={f.key}>
                <label htmlFor={f.key}>{f.label}</label>
                <div className="input-unit">
                  <input
                    id={f.key}
                    className="input"
                    inputMode="decimal"
                    value={vals[f.key]}
                    onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value.replace(",", ".") }))}
                    aria-invalid={errors[f.key] ? true : undefined}
                    aria-describedby={`${f.key}-hint`}
                  />
                  <span>{unitLabel}</span>
                </div>
                {errors[f.key] ? (
                  <span className="err">{errors[f.key]}</span>
                ) : (
                  <span className="hint" id={`${f.key}-hint`}>
                    {f.hint}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {existing && (
          <div className="no-print" style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (window.confirm(`Delete ${existing.full_name} and their measurements from this device?`)) {
                  deleteClient(existing.client_id);
                  router.push("/app/clients");
                }
              }}
            >
              <Trash2 size={16} strokeWidth={1.5} />
              Delete client
            </button>
          </div>
        )}
        <button type="submit" hidden />
      </form>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}

function ClientRoute() {
  const params = useSearchParams();
  const hydrated = useHydrated();
  const id = params.get("id");
  if (!hydrated) return null;
  const existing = id ? getClient(id) : undefined;
  if (id && !existing) {
    return (
      <div className="card" style={{ marginTop: 24 }}>
        <div className="empty">
          <h3>Client not found on this device</h3>
          <p>It may have been deleted, or saved on another phone. Restore a backup in Settings to bring it here.</p>
          <div className="actions">
            <Link href="/app/clients" className="btn btn-secondary">
              Back to clients
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return <Editor key={id ?? "new"} existing={existing} />;
}

export default function ClientPage() {
  return (
    <Suspense fallback={null}>
      <ClientRoute />
    </Suspense>
  );
}
