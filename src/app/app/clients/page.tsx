"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus, Search, Scissors } from "lucide-react";
import { addSampleClient, useClients, useHydrated } from "@/lib/store";
import { initials, relativeDate } from "@/lib/format";

export default function ClientsPage() {
  const clients = useClients();
  const hydrated = useHydrated();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...clients]
      .filter((c) => !s || c.full_name.toLowerCase().includes(s) || c.phone_number.includes(s) || c.client_id.toLowerCase().includes(s))
      .sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [clients, q]);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Clients</h1>
          <p className="sub">{hydrated ? `${clients.length} saved on this device` : "Loading"}</p>
        </div>
        <div className="page-actions" style={{ flex: "1 1 auto", justifyContent: "flex-end" }}>
          <label className="search">
            <span className="sr-only">Search clients</span>
            <Search size={16} strokeWidth={1.5} />
            <input className="input" type="search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <Link href="/app/client" className="btn btn-primary">
            <Plus size={16} strokeWidth={1.5} />
            New client
          </Link>
        </div>
      </header>

      <section className="card">
        {hydrated && clients.length === 0 ? (
          <div className="empty">
            <h3>Your client book is empty</h3>
            <p>Measurements are stored on this phone or computer, so they are there even without data.</p>
            <div className="actions">
              <Link href="/app/client" className="btn btn-primary">
                Add a client
              </Link>
              <button className="btn btn-secondary" onClick={() => addSampleClient()}>
                Add a sample client
              </button>
            </div>
          </div>
        ) : rows.length === 0 && hydrated ? (
          <div className="empty">
            <h3>No match for “{q}”</h3>
            <p>Try a first name, phone number or client ID.</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th className="hide-sm">Phone</th>
                <th className="r hide-sm">Bust</th>
                <th className="r hide-sm">Waist</th>
                <th className="r hide-sm">Hip</th>
                <th className="hide-sm">Updated</th>
                <th className="r">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.client_id}>
                  <td>
                    <Link href={`/app/client?id=${c.client_id}`} className="who">
                      <span className="avatar">{initials(c.full_name)}</span>
                      <span>
                        <span style={{ display: "block" }}>{c.full_name}</span>
                        <span className="mono" style={{ fontSize: 12, color: "var(--text-3)" }}>
                          {c.client_id}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="hide-sm mono">{c.phone_number || "—"}</td>
                  <td className="r hide-sm mono">{c.measurements.bust}</td>
                  <td className="r hide-sm mono">{c.measurements.waist}</td>
                  <td className="r hide-sm mono">{c.measurements.hip}</td>
                  <td className="hide-sm">{relativeDate(c.last_updated)}</td>
                  <td className="r">
                    <Link href={`/app/pattern?client=${c.client_id}`} className="btn btn-ghost btn-sm" aria-label={`Draft pattern for ${c.full_name}`}>
                      <Scissors size={16} strokeWidth={1.5} />
                      Draft
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
