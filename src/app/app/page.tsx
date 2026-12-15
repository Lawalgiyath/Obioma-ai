"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Plus, Scissors, Upload } from "lucide-react";
import { addSampleClient, useClients, useHydrated, usePrefs } from "@/lib/store";
import { initials, relativeDate } from "@/lib/format";

export default function Workshop() {
  const clients = useClients();
  const prefs = usePrefs();
  const hydrated = useHydrated();
  const router = useRouter();

  const month = new Date().toISOString().slice(0, 7);
  const updatedThisMonth = clients.filter((c) => c.last_updated.startsWith(month)).length;
  const recent = [...clients].sort((a, b) => b.last_updated.localeCompare(a.last_updated)).slice(0, 6);
  const monthName = new Date().toLocaleDateString("en-NG", { month: "long", year: "numeric" });

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Workshop</h1>
          <p className="sub">{monthName}</p>
        </div>
        <div className="page-actions">
          <Link href="/app/client" className="btn btn-secondary">
            <Plus size={16} strokeWidth={1.5} />
            New client
          </Link>
          <Link href="/app/pattern" className="btn btn-primary">
            <Scissors size={16} strokeWidth={1.5} />
            Draft a pattern
          </Link>
        </div>
      </header>

      <section className="stats" aria-label="Summary">
        <div className="card card-pad stat">
          <div className="label">Clients</div>
          <div className="value">{hydrated ? clients.length : "–"}</div>
          <div className="note">Saved on this device</div>
        </div>
        <div className="card card-pad stat">
          <div className="label">Measurements updated</div>
          <div className="value">{hydrated ? updatedThisMonth : "–"}</div>
          <div className="note">This month</div>
        </div>
        <div className="card card-pad stat">
          <div className="label">Cloud credits</div>
          <div className="value">{hydrated ? prefs.credits : "–"}</div>
          <div className="note">5 free every month</div>
        </div>
        <div className="card card-pad stat">
          <div className="label">Default fabric</div>
          <div className="value">{prefs.unit === "cm" ? `${Math.round(prefs.fabricWidth * 2.54)} cm` : `${prefs.fabricWidth}″`}</div>
          <div className="note">Width used for yardage</div>
        </div>
      </section>

      <div className="dash-grid">
        <section className="card" aria-labelledby="recent-h">
          <div className="card-head">
            <h2 id="recent-h">Recent clients</h2>
            {clients.length > 0 && (
              <Link href="/app/clients" className="link" style={{ fontSize: 13 }}>
                See all
              </Link>
            )}
          </div>
          {hydrated && clients.length === 0 ? (
            <div className="empty">
              <h3>No clients yet</h3>
              <p>Add a client&apos;s measurements once, then draft their bodice, sleeve and skirt whenever they order.</p>
              <div className="actions">
                <Link href="/app/client" className="btn btn-primary">
                  Add first client
                </Link>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    const id = addSampleClient();
                    router.push(`/app/pattern?client=${id}`);
                  }}
                >
                  Try with a sample client
                </button>
              </div>
            </div>
          ) : (
            <ul className="list">
              {recent.map((c) => (
                <li key={c.client_id}>
                  <Link href={`/app/client?id=${c.client_id}`} className="list-row">
                    <span className="avatar">{initials(c.full_name)}</span>
                    <span style={{ minWidth: 0 }}>
                      <span className="name" style={{ display: "block" }}>
                        {c.full_name}
                      </span>
                      <span className="meta mono">
                        Bust {c.measurements.bust} · Waist {c.measurements.waist} · Hip {c.measurements.hip}
                      </span>
                    </span>
                    <span className="right">
                      {relativeDate(c.last_updated)}
                      <ChevronRight size={16} strokeWidth={1.5} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="next-h">
          <div className="card-head">
            <h2 id="next-h">Quick start</h2>
          </div>
          <ul className="list">
            <li>
              <Link href="/app/client" className="list-row">
                <span className="avatar">1</span>
                <span className="name">Take measurements</span>
                <ChevronRight size={16} strokeWidth={1.5} color="var(--text-3)" />
              </Link>
            </li>
            <li>
              <Link href="/app/pattern" className="list-row">
                <span className="avatar">2</span>
                <span className="name">Draft and print the pattern</span>
                <ChevronRight size={16} strokeWidth={1.5} color="var(--text-3)" />
              </Link>
            </li>
            <li>
              <Link href="/app/settings" className="list-row">
                <span className="avatar">
                  <Upload size={14} strokeWidth={1.5} />
                </span>
                <span className="name">Back up your client book</span>
                <ChevronRight size={16} strokeWidth={1.5} color="var(--text-3)" />
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
