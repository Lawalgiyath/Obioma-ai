"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MessageCircle, Plus, Scissors, Trash2, X } from "lucide-react";
import { setLiveContext } from "@/lib/ai-context";
import { deleteOrder, newOrderId, saveOrder, useClients, useHydrated, useOrders, usePrefs } from "@/lib/store";
import {
  GARMENT_TYPES,
  ORDER_STATUSES,
  fmtNaira,
  type GarmentType,
  type Order,
  type OrderStatus,
} from "@/lib/types";
import { waLink } from "@/lib/format";

function receiptText(o: Order, workshopName: string): string {
  const balance = Math.max(0, o.total_ngn - o.deposit_ngn);
  const lines = [
    `Hello ${o.client_name},`,
    ``,
    `Order update from ${workshopName || "our workshop"} (${o.order_id}):`,
    `Style: ${o.title}`,
    `Status: ${ORDER_STATUSES.find((s) => s.value === o.status)?.label ?? o.status}`,
    o.total_ngn > 0 ? `Total: ${fmtNaira(o.total_ngn)} | Paid: ${fmtNaira(o.deposit_ngn)} | Balance: ${fmtNaira(balance)}` : "",
    o.fitting_date ? `Fitting date: ${o.fitting_date}` : "",
    o.due_date ? `Collection date: ${o.due_date}` : "",
    ``,
    o.status === "ready"
      ? "Your outfit is ready for collection. Please let us know when you would like to stop by."
      : "Thank you for trusting us with your outfit.",
  ].filter(Boolean);
  return lines.join("\n");
}

export default function OrdersPage() {
  const orders = useOrders();
  const clients = useClients();
  const prefs = usePrefs();
  const hydrated = useHydrated();

  const [filter, setFilter] = useState<"active" | "ready" | "collected" | "all">("active");
  const [creating, setCreating] = useState(false);

  // Form state
  const [clientId, setClientId] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [title, setTitle] = useState("");
  const [garmentType, setGarmentType] = useState<GarmentType>("gown");
  const [fabricNote, setFabricNote] = useState("");
  const [fabricYards, setFabricYards] = useState("6");
  const [totalNgn, setTotalNgn] = useState("35000");
  const [depositNgn, setDepositNgn] = useState("15000");
  const [materialCost, setMaterialCost] = useState("6000");
  const [fittingDate, setFittingDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [formErr, setFormErr] = useState<string | null>(null);

  useEffect(() => {
    setLiveContext({ page: "orders", activeClient: null, pattern: null });
  }, []);

  const pickClient = (id: string) => {
    setClientId(id);
    const c = clients.find((x) => x.client_id === id);
    if (c) {
      setClientName(c.full_name);
      setClientPhone(c.phone_number);
      if (c.profile_type === "male") setGarmentType("senator");
    }
  };

  const resetForm = () => {
    setClientId("");
    setClientName("");
    setClientPhone("");
    setTitle("");
    setGarmentType("gown");
    setFabricNote("");
    setFabricYards("6");
    setTotalNgn("35000");
    setDepositNgn("15000");
    setMaterialCost("6000");
    setFittingDate("");
    setDueDate("");
    setNotes("");
    setFormErr(null);
  };

  const submitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !title.trim()) {
      setFormErr("Enter a client name and outfit style");
      return;
    }
    saveOrder({
      order_id: newOrderId(),
      client_id: clientId,
      client_name: clientName.trim(),
      client_phone: clientPhone.trim(),
      title: title.trim(),
      garment_type: garmentType,
      status: "measured",
      fabric_note: fabricNote.trim(),
      fabric_yards: parseFloat(fabricYards) || 0,
      total_ngn: Math.max(0, Math.round(Number(totalNgn) || 0)),
      deposit_ngn: Math.max(0, Math.round(Number(depositNgn) || 0)),
      material_cost_ngn: Math.max(0, Math.round(Number(materialCost) || 0)),
      fitting_date: fittingDate,
      due_date: dueDate,
      notes: notes.trim(),
      updated_at: new Date().toISOString(),
    });
    resetForm();
    setCreating(false);
  };

  const updateStatus = (o: Order, status: OrderStatus) => {
    saveOrder({ ...o, status });
  };

  const markPaid = (o: Order) => {
    saveOrder({ ...o, deposit_ngn: o.total_ngn });
  };

  const summary = useMemo(() => {
    const active = orders.filter((o) => o.status !== "collected");
    const ready = orders.filter((o) => o.status === "ready").length;
    const balance = active.reduce((s, o) => s + Math.max(0, o.total_ngn - o.deposit_ngn), 0);
    const profit = active.reduce((s, o) => s + Math.max(0, o.total_ngn - o.material_cost_ngn), 0);
    return { activeCount: active.length, ready, balance, profit };
  }, [orders]);

  const rows = useMemo(() => {
    return [...orders]
      .filter((o) => {
        if (filter === "active") return o.status !== "collected";
        if (filter === "ready") return o.status === "ready";
        if (filter === "collected") return o.status === "collected";
        return true;
      })
      .sort((a, b) => (a.due_date || "9999").localeCompare(b.due_date || "9999"));
  }, [orders, filter]);

  const liveProfit = Math.max(0, (Number(totalNgn) || 0) - (Number(materialCost) || 0));
  const liveBalance = Math.max(0, (Number(totalNgn) || 0) - (Number(depositNgn) || 0));

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Orders and fittings</h1>
          <p className="sub">Track outfits, fabric dropped, deposits, balances and fitting dates</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={() => setCreating((v) => !v)}>
            {creating ? <X size={16} strokeWidth={1.5} /> : <Plus size={16} strokeWidth={1.5} />}
            {creating ? "Close form" : "New order"}
          </button>
        </div>
      </header>

      <section className="stats" aria-label="Order summary">
        <div className="card card-pad stat">
          <div className="label">Active jobs</div>
          <div className="value">{hydrated ? summary.activeCount : "–"}</div>
          <div className="note">In workshop now</div>
        </div>
        <div className="card card-pad stat">
          <div className="label">Ready for pickup</div>
          <div className="value">{hydrated ? summary.ready : "–"}</div>
          <div className="note">Awaiting collection</div>
        </div>
        <div className="card card-pad stat">
          <div className="label">Unpaid balance</div>
          <div className="value mono">{hydrated ? fmtNaira(summary.balance) : "–"}</div>
          <div className="note">Due on collection</div>
        </div>
        <div className="card card-pad stat">
          <div className="label">Expected workmanship</div>
          <div className="value mono">{hydrated ? fmtNaira(summary.profit) : "–"}</div>
          <div className="note">Total minus materials</div>
        </div>
      </section>

      {creating && (
        <section className="card" style={{ marginBottom: 16 }}>
          <div className="card-head">
            <h2>Log a bespoke order</h2>
            <span className="meta mono">
              Balance {fmtNaira(liveBalance)} · Net {fmtNaira(liveProfit)}
            </span>
          </div>
          <form onSubmit={submitOrder} className="card-pad form-grid" noValidate>
            <div className="field">
              <label htmlFor="ord-client-pick">Saved client (optional)</label>
              <select
                id="ord-client-pick"
                className="select"
                value={clientId}
                onChange={(e) => pickClient(e.target.value)}
              >
                <option value="">Walk-in or enter manually</option>
                {clients.map((c) => (
                  <option key={c.client_id} value={c.client_id}>
                    {c.full_name} ({c.profile_type === "male" ? "Men's" : "Women's"})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ord-name">Client name</label>
              <input
                id="ord-name"
                className="input"
                placeholder="Amaka Oba"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="ord-phone">Client WhatsApp</label>
              <input
                id="ord-phone"
                className="input mono"
                placeholder="2348031234567"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="ord-type">Garment category</label>
              <select
                id="ord-type"
                className="select"
                value={garmentType}
                onChange={(e) => setGarmentType(e.target.value as GarmentType)}
              >
                {GARMENT_TYPES.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ord-title">Style description</label>
              <input
                id="ord-title"
                className="input"
                placeholder="Aso-Ebi six-pieces corset gown"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="ord-fabric">Fabric dropped</label>
              <input
                id="ord-fabric"
                className="input"
                placeholder="6 yds Indigo Ankara + gold lace trim"
                value={fabricNote}
                onChange={(e) => setFabricNote(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="ord-total">Total price (₦)</label>
              <input
                id="ord-total"
                className="input mono"
                inputMode="numeric"
                value={totalNgn}
                onChange={(e) => setTotalNgn(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="field">
              <label htmlFor="ord-deposit">Deposit paid (₦)</label>
              <input
                id="ord-deposit"
                className="input mono"
                inputMode="numeric"
                value={depositNgn}
                onChange={(e) => setDepositNgn(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="field">
              <label htmlFor="ord-mat">Lining, zip &amp; materials cost (₦)</label>
              <input
                id="ord-mat"
                className="input mono"
                inputMode="numeric"
                value={materialCost}
                onChange={(e) => setMaterialCost(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="field">
              <label htmlFor="ord-yards">Yards supplied</label>
              <input
                id="ord-yards"
                className="input mono"
                inputMode="decimal"
                value={fabricYards}
                onChange={(e) => setFabricYards(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="ord-fit">Fitting date</label>
              <input
                id="ord-fit"
                type="date"
                className="input mono"
                value={fittingDate}
                onChange={(e) => setFittingDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="ord-due">Collection / owambe date</label>
              <input
                id="ord-due"
                type="date"
                className="input mono"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="ord-notes">Tailoring notes</label>
              <input
                id="ord-notes"
                className="input"
                placeholder="Invisible back zip, padded cups, modest neckline"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            {formErr && (
              <div className="err" style={{ gridColumn: "1 / -1" }}>
                {formErr}
              </div>
            )}
            <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setCreating(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save order
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="sheet-tools" style={{ marginBottom: 12 }}>
        <div className="segmented" role="group" aria-label="Filter orders">
          {(["active", "ready", "collected", "all"] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === "active" ? "In progress" : f === "ready" ? "Ready" : f === "collected" ? "Collected" : "All"}
            </button>
          ))}
        </div>
      </div>

      <section className="card">
        {hydrated && rows.length === 0 ? (
          <div className="empty">
            <h3>No orders in this view</h3>
            <p>Log client outfits with deposits, fabric dropped and fitting dates, or ask Master Cutter to create one from a message.</p>
            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
                Log first order
              </button>
            </div>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Order and client</th>
                <th className="hide-sm">Dates</th>
                <th className="r hide-sm">Total / balance</th>
                <th>Stage</th>
                <th className="r">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const balance = Math.max(0, o.total_ngn - o.deposit_ngn);
                const msg = receiptText(o, prefs.workshopName);
                return (
                  <tr key={o.order_id}>
                    <td style={{ paddingTop: 12, paddingBottom: 12, height: "auto" }}>
                      <div style={{ color: "var(--text)", fontWeight: 500 }}>{o.title}</div>
                      <div style={{ fontSize: 13, color: "var(--text-2)" }}>
                        {o.client_name}
                        {o.fabric_note ? ` · ${o.fabric_note}` : ""}
                      </div>
                      <div className="mono" style={{ fontSize: 12, color: "var(--text-3)" }}>
                        {o.order_id}
                      </div>
                    </td>
                    <td className="hide-sm mono" style={{ fontSize: 12 }}>
                      <div>{o.fitting_date ? `Fit: ${o.fitting_date}` : "No fitting set"}</div>
                      <div style={{ color: "var(--text)" }}>{o.due_date ? `Due: ${o.due_date}` : "—"}</div>
                    </td>
                    <td className="r hide-sm mono">
                      <div style={{ color: "var(--text)" }}>{fmtNaira(o.total_ngn)}</div>
                      <div style={{ fontSize: 12, color: balance > 0 ? "var(--warn)" : "var(--positive)" }}>
                        {balance > 0 ? `Bal ${fmtNaira(balance)}` : "Paid in full"}
                      </div>
                    </td>
                    <td>
                      <select
                        className="select"
                        aria-label={`Stage for ${o.title}`}
                        style={{ height: 32, fontSize: 13, padding: "0 8px" }}
                        value={o.status}
                        onChange={(e) => updateStatus(o, e.target.value as OrderStatus)}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="r">
                      <div style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                        {balance > 0 && (
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => markPaid(o)} title="Mark balance paid">
                            Paid
                          </button>
                        )}
                        {o.client_id && (
                          <Link href={`/app/pattern?client=${o.client_id}`} className="btn btn-ghost btn-sm" title="Draft pattern">
                            <Scissors size={15} strokeWidth={1.5} />
                          </Link>
                        )}
                        {o.client_phone && (
                          <a
                            href={`${waLink(o.client_phone)}?text=${encodeURIComponent(msg)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost btn-sm"
                            title="Send WhatsApp receipt or update"
                            aria-label={`WhatsApp update for ${o.client_name}`}
                          >
                            <MessageCircle size={15} strokeWidth={1.5} />
                          </a>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            if (window.confirm(`Delete order ${o.order_id}?`)) deleteOrder(o.order_id);
                          }}
                          aria-label={`Delete ${o.order_id}`}
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      </div>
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
