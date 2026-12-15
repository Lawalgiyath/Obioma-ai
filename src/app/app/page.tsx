"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, ClipboardList, Plus, Scissors, Upload } from "lucide-react";
import { setLiveContext } from "@/lib/ai-context";
import { addSampleClient, useClients, useHydrated, useOrders, usePrefs } from "@/lib/store";
import { fmtNaira, ORDER_STATUSES } from "@/lib/types";
import { initials, relativeDate } from "@/lib/format";

export default function Workshop() {
  const clients = useClients();
  const orders = useOrders();
  const prefs = usePrefs();
  const hydrated = useHydrated();
  const router = useRouter();

  useEffect(() => {
    setLiveContext({ page: "workshop", activeClient: null, pattern: null });
  }, []);

  const activeOrders = orders.filter((o) => o.status !== "collected");
  const balanceDue = activeOrders.reduce((s, o) => s + Math.max(0, o.total_ngn - o.deposit_ngn), 0);
  const recentClients = [...clients].sort((a, b) => b.last_updated.localeCompare(a.last_updated)).slice(0, 5);
  const upcomingOrders = [...activeOrders]
    .sort((a, b) => (a.due_date || "9999").localeCompare(b.due_date || "9999"))
    .slice(0, 5);
  const monthName = new Date().toLocaleDateString("en-NG", { month: "long", year: "numeric" });

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{prefs.workshopName || "Workshop"}</h1>
          <p className="sub">
            {monthName}
            {prefs.city ? ` · ${prefs.city}` : ""}
          </p>
        </div>
        <div className="page-actions">
          <Link href="/app/orders" className="btn btn-secondary">
            <ClipboardList size={16} strokeWidth={1.5} />
            Orders
          </Link>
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
          <div className="label">Active orders</div>
          <div className="value">{hydrated ? activeOrders.length : "–"}</div>
          <div className="note">In workshop now</div>
        </div>
        <div className="card card-pad stat">
          <div className="label">Unpaid balances</div>
          <div className="value mono">{hydrated ? fmtNaira(balanceDue) : "–"}</div>
          <div className="note">Across active jobs</div>
        </div>
        <div className="card card-pad stat">
          <div className="label">Clients</div>
          <div className="value">{hydrated ? clients.length : "–"}</div>
          <div className="note">Women&apos;s and men&apos;s</div>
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
              <p>Add a client&apos;s measurements once, or paste raw WhatsApp measurements into Master Cutter to save them in one tap.</p>
              <div className="actions">
                <Link href="/app/client" className="btn btn-primary">
                  Add first client
                </Link>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    const id = addSampleClient("female");
                    router.push(`/app/pattern?client=${id}`);
                  }}
                >
                  Sample women&apos;s gown
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    const id = addSampleClient("male");
                    router.push(`/app/pattern?client=${id}`);
                  }}
                >
                  Sample men&apos;s senator
                </button>
              </div>
            </div>
          ) : (
            <ul className="list">
              {recentClients.map((c) => {
                const isMale = c.profile_type === "male";
                return (
                  <li key={c.client_id}>
                    <Link href={`/app/client?id=${c.client_id}`} className="list-row">
                      <span className="avatar">{initials(c.full_name)}</span>
                      <span style={{ minWidth: 0 }}>
                        <span className="name" style={{ display: "block" }}>
                          {c.full_name}
                        </span>
                        <span className="meta mono">
                          {isMale
                            ? `Chest ${c.measurements.chest ?? c.measurements.bust} · Waist ${c.measurements.waist} · Lap ${c.measurements.thigh ?? "—"}`
                            : `Bust ${c.measurements.bust} · Waist ${c.measurements.waist} · Hip ${c.measurements.hip}`}
                        </span>
                      </span>
                      <span className="right">
                        {relativeDate(c.last_updated)}
                        <ChevronRight size={16} strokeWidth={1.5} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="orders-h">
          <div className="card-head">
            <h2 id="orders-h">Upcoming orders</h2>
            <Link href="/app/orders" className="link" style={{ fontSize: 13 }}>
              All orders
            </Link>
          </div>
          {hydrated && upcomingOrders.length === 0 ? (
            <ul className="list">
              <li>
                <Link href="/app/orders" className="list-row">
                  <span className="avatar">1</span>
                  <span className="name">Log your first order and deposit</span>
                  <ChevronRight size={16} strokeWidth={1.5} color="var(--text-3)" />
                </Link>
              </li>
              <li>
                <Link href="/app/pattern" className="list-row">
                  <span className="avatar">2</span>
                  <span className="name">Draft and check chalk marks</span>
                  <ChevronRight size={16} strokeWidth={1.5} color="var(--text-3)" />
                </Link>
              </li>
              <li>
                <Link href="/app/settings" className="list-row">
                  <span className="avatar">
                    <Upload size={14} strokeWidth={1.5} />
                  </span>
                  <span className="name">Sync or back up your book</span>
                  <ChevronRight size={16} strokeWidth={1.5} color="var(--text-3)" />
                </Link>
              </li>
            </ul>
          ) : (
            <ul className="list">
              {upcomingOrders.map((o) => {
                const bal = Math.max(0, o.total_ngn - o.deposit_ngn);
                const statusLabel = ORDER_STATUSES.find((s) => s.value === o.status)?.label ?? o.status;
                return (
                  <li key={o.order_id}>
                    <Link href="/app/orders" className="list-row">
                      <span className="avatar">{initials(o.client_name)}</span>
                      <span style={{ minWidth: 0 }}>
                        <span className="name" style={{ display: "block" }}>
                          {o.title}
                        </span>
                        <span className="meta">
                          {o.client_name} · {statusLabel}
                          {o.due_date ? ` · Due ${o.due_date}` : ""}
                        </span>
                      </span>
                      <span className="right mono" style={{ color: bal > 0 ? "var(--warn)" : "var(--positive)" }}>
                        {bal > 0 ? fmtNaira(bal) : "Paid"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
