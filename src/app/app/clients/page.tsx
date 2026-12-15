"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Scissors } from "lucide-react";
import { setLiveContext } from "@/lib/ai-context";
import { addSampleClient, useClients, useHydrated } from "@/lib/store";
import { initials, relativeDate } from "@/lib/format";

export default function ClientsPage() {
  const clients = useClients();
  const hydrated = useHydrated();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "female" | "male">("all");

  useEffect(() => {
    setLiveContext({ page: "clients", activeClient: null, pattern: null });
  }, []);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...clients]
      .filter((c) => {
        if (filter !== "all" && (c.profile_type ?? "female") !== filter) return false;
        return !s || c.full_name.toLowerCase().includes(s) || c.phone_number.includes(s) || c.client_id.toLowerCase().includes(s);
      })
      .sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [clients, q, filter]);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Clients</h1>
          <p className="sub">{hydrated ? `${clients.length} in your measurement book` : "Loading"}</p>
        </div>
        <div className="page-actions" style={{ flex: "1 1 auto", justifyContent: "flex-end" }}>
          <div className="segmented" role="group" aria-label="Filter by garment type">
            <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
              All
            </button>
            <button type="button" aria-pressed={filter === "female"} onClick={() => setFilter("female")}>
              Women&apos;s
            </button>
            <button type="button" aria-pressed={filter === "male"} onClick={() => setFilter("male")}>
              Men&apos;s
            </button>
          </div>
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
            <p>Save measurements offline on your device, and sign in anytime to sync them to Postgres across your phones.</p>
            <div className="actions">
              <Link href="/app/client" className="btn btn-primary">
                Add a client
              </Link>
              <button className="btn btn-secondary" onClick={() => addSampleClient("female")}>
                Sample women&apos;s
              </button>
              <button className="btn btn-secondary" onClick={() => addSampleClient("male")}>
                Sample men&apos;s
              </button>
            </div>
          </div>
        ) : rows.length === 0 && hydrated ? (
          <div className="empty">
            <h3>No match found</h3>
            <p>Try a first name, phone number or client ID</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th className="hide-sm">Profile</th>
                <th className="hide-sm">Phone</th>
                <th className="r hide-sm">Bust / Chest</th>
                <th className="r hide-sm">Waist</th>
                <th className="r hide-sm">Hip / Seat</th>
                <th className="hide-sm">Updated</th>
                <th className="r">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const isMale = c.profile_type === "male";
                return (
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
                    <td className="hide-sm">{isMale ? "Men's" : "Women's"}</td>
                    <td className="hide-sm mono">{c.phone_number || "—"}</td>
                    <td className="r hide-sm mono">{isMale ? (c.measurements.chest ?? c.measurements.bust) : c.measurements.bust}</td>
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
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
