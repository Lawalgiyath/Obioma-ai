"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUp,
  Check,
  ExternalLink,
  Mic,
  MicOff,
  Scissors,
  Trash2,
  X,
} from "lucide-react";
import type { AiAction, AiStructuredReply } from "@/app/api/ai/assistant/route";
import { dispatchPatternPatch, useLiveContext } from "@/lib/ai-context";
import {
  newClientId,
  newOrderId,
  saveClient,
  saveOrder,
  setPrefs,
  useClients,
  useOrders,
  usePrefs,
} from "@/lib/store";
import { SAMPLE_MALE_MEASUREMENTS, SAMPLE_MEASUREMENTS, type GarmentType, type Measurements, type ProfileType } from "@/lib/types";
import { waLink } from "@/lib/format";

interface ChatItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  parsed?: AiStructuredReply | null;
  applied?: boolean;
}

interface SpeechRecEvent {
  results: { [index: number]: { [index: number]: { transcript: string } } };
}

interface SpeechRec {
  lang: string;
  interimResults: boolean;
  onresult: ((e: SpeechRecEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function MasterCutter({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const live = useLiveContext();
  const clients = useClients();
  const orders = useOrders();
  const prefs = usePrefs();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [loadedHistory, setLoadedHistory] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<SpeechRec | null>(null);

  useEffect(() => {
    if (!open || !signedIn || loadedHistory) return;
    setLoadedHistory(true);
    fetch("/api/ai/assistant")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { messages?: ChatItem[] } | null) => {
        if (d?.messages && d.messages.length > 0) setMessages(d.messages);
      })
      .catch(() => {});
  }, [open, signedIn, loadedHistory]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  const prompts = useMemo(() => {
    if (live.page === "pattern" && live.activeClient) {
      return [
        `Check ${live.activeClient.full_name.split(" ")[0]}'s measurements for fit traps before I cut`,
        "Give me freehand chalk cutting marks for this block",
        "Write a polite WhatsApp quote for this outfit",
      ];
    }
    if (live.page === "orders") {
      return [
        "Which fittings or balances need attention first?",
        "Write a WhatsApp pickup reminder for my ready orders",
        "Help me price a 6-yard Ankara corset gown with profit margin",
      ];
    }
    if (live.page === "client") {
      return [
        "Extract measurements from WhatsApp text and save client",
        "Check if these body ratios need princess seam or dart changes",
        "How many yards of 45″ Ankara will this body need?",
      ];
    }
    return [
      "Check fit traps & freehand chalk marks for a 36-30-41.5 corset",
      "Extract client: Seyi Ade, 08035551234, men's senator, chest 42, shoulder 18.5, top 36, waist 36, lap 25, trouser 41",
      "What should I cut and follow up on today?",
    ];
  }, [live.page, live.activeClient]);

  const buildPayloadContext = () => {
    const activeOrders = orders.filter((o) => o.status !== "collected");
    const unpaidNgn = activeOrders.reduce((s, o) => s + Math.max(0, o.total_ngn - o.deposit_ngn), 0);
    return {
      page: live.page,
      workshopName: prefs.workshopName || "My Workshop",
      city: prefs.city || "Nigeria",
      unit: prefs.unit,
      seamInches: prefs.seam,
      fabricWidthInches: prefs.fabricWidth,
      clientsCount: clients.length,
      activeClient: live.activeClient
        ? {
            client_id: live.activeClient.client_id,
            full_name: live.activeClient.full_name,
            phone_number: live.activeClient.phone_number,
            profile_type: live.activeClient.profile_type ?? "female",
            notes: live.activeClient.notes,
            measurements_inches: live.activeClient.measurements,
          }
        : null,
      pattern: live.pattern ?? null,
      ordersSummary: {
        activeCount: activeOrders.length,
        unpaidBalanceNgn: unpaidNgn,
        recentActive: activeOrders.slice(0, 6).map((o) => ({
          order_id: o.order_id,
          client: o.client_name,
          phone: o.client_phone,
          title: o.title,
          status: o.status,
          balance_ngn: Math.max(0, o.total_ngn - o.deposit_ngn),
          fitting_date: o.fitting_date,
          due_date: o.due_date,
        })),
      },
    };
  };

  const send = async (text?: string) => {
    const q = (text ?? input).trim();
    if (!q || loading) return;
    setError(null);
    setInput("");

    const userItem: ChatItem = { id: `u-${Date.now()}`, role: "user", content: q };
    const nextHist = [...messages, userItem];
    setMessages(nextHist);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: q,
          history: nextHist.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          context: buildPayloadContext(),
        }),
      });
      const data = (await res.json()) as AiStructuredReply & { error?: string };
      if (!res.ok) {
        setError(data.error || "Master Cutter could not answer right now");
        setLoading(false);
        return;
      }
      setMessages((cur) => [
        ...cur,
        { id: `a-${Date.now()}`, role: "assistant", content: data.reply, parsed: data },
      ]);
    } catch {
      setError("You appear to be offline. Pattern drafting still works; Master Cutter needs data.");
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const W = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) {
      setError("Voice input is not supported in this browser");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-NG";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript ?? "";
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const applyAction = (msgId: string, action: AiAction) => {
    const p = action.payload ?? {};
    if (action.type === "save_client") {
      const profile: ProfileType = p.profile_type === "male" ? "male" : "female";
      const base = profile === "male" ? SAMPLE_MALE_MEASUREMENTS : SAMPLE_MEASUREMENTS;
      const rawM = (p.measurements ?? {}) as Partial<Measurements>;
      const m: Measurements = { ...base };
      for (const [k, v] of Object.entries(rawM)) {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) {
          (m as unknown as Record<string, number>)[k] = Math.round(n * 100) / 100;
        }
      }
      const id = newClientId();
      saveClient({
        client_id: id,
        full_name: String(p.full_name || "New client").trim(),
        phone_number: String(p.phone_number || "").trim(),
        profile_type: profile,
        notes: String(p.notes || "Captured by Master Cutter").trim(),
        last_updated: new Date().toISOString(),
        measurements: m,
      });
      setMessages((cur) => cur.map((x) => (x.id === msgId ? { ...x, applied: true } : x)));
      router.push(`/app/pattern?client=${id}`);
      return;
    }

    if (action.type === "create_order") {
      const clientName = String(p.client_name || live.activeClient?.full_name || "Walk-in client").trim();
      const matched = clients.find((c) => c.full_name.toLowerCase() === clientName.toLowerCase()) ?? live.activeClient;
      saveOrder({
        order_id: newOrderId(),
        client_id: matched?.client_id ?? "",
        client_name: clientName,
        client_phone: String(p.client_phone || matched?.phone_number || "").trim(),
        title: String(p.title || "Bespoke outfit").trim(),
        garment_type: (p.garment_type as GarmentType) || "gown",
        status: "measured",
        fabric_note: String(p.fabric_note || "").trim(),
        fabric_yards: Number(p.fabric_yards) || 0,
        total_ngn: Math.round(Number(p.total_ngn) || 0),
        deposit_ngn: Math.round(Number(p.deposit_ngn) || 0),
        material_cost_ngn: Math.round(Number(p.material_cost_ngn) || 0),
        fitting_date: String(p.fitting_date || ""),
        due_date: String(p.due_date || ""),
        notes: String(p.notes || "").trim(),
        updated_at: new Date().toISOString(),
      });
      setMessages((cur) => cur.map((x) => (x.id === msgId ? { ...x, applied: true } : x)));
      router.push("/app/orders");
      return;
    }

    if (action.type === "update_pattern") {
      if (typeof p.fabricWidth === "number") setPrefs({ fabricWidth: p.fabricWidth });
      if (typeof p.seam === "number") setPrefs({ seam: p.seam });
      dispatchPatternPatch({
        princess: typeof p.princess === "boolean" ? p.princess : undefined,
        sixPieces: typeof p.sixPieces === "boolean" ? p.sixPieces : undefined,
        skirt: typeof p.skirt === "boolean" ? p.skirt : undefined,
        sleeve: typeof p.sleeve === "boolean" ? p.sleeve : undefined,
        trouser: typeof p.trouser === "boolean" ? p.trouser : undefined,
      });
      setMessages((cur) => cur.map((x) => (x.id === msgId ? { ...x, applied: true } : x)));
      return;
    }

    if (action.type === "whatsapp_message") {
      const text = String(p.text || "");
      const phone = String(p.phone || live.activeClient?.phone_number || "").replace(/\D/g, "");
      if (phone) {
        window.open(`${waLink(phone)}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
      } else if (text && navigator.clipboard) {
        void navigator.clipboard.writeText(text);
      }
      setMessages((cur) => cur.map((x) => (x.id === msgId ? { ...x, applied: true } : x)));
    }
  };

  const clearHistory = async () => {
    setMessages([]);
    if (signedIn) {
      await fetch("/api/ai/assistant", { method: "DELETE" }).catch(() => {});
    }
  };

  const contextTag = live.activeClient
    ? `${live.activeClient.full_name} · ${live.page}`
    : `${live.page} · ${clients.length} clients`;

  return (
    <>
      {!open && (
        <button
          type="button"
          className="ai-fab no-print"
          onClick={() => setOpen(true)}
          aria-label="Open Master Cutter AI"
        >
          <Scissors size={16} strokeWidth={1.5} />
          <span>Master Cutter</span>
          {live.activeClient && <span className="ai-fab-ctx">{live.activeClient.full_name.split(" ")[0]}</span>}
        </button>
      )}

      {open && (
        <aside className="ai-drawer no-print" aria-label="Obioma Master Cutter AI">
          <div className="ai-head">
            <div>
              <h2>Master Cutter</h2>
              <p className="mono">{contextTag}</p>
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              {messages.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={clearHistory}
                  aria-label="Clear conversation"
                  title="Clear conversation"
                >
                  <Trash2 size={14} strokeWidth={1.5} />
                </button>
              )}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)} aria-label="Close">
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="ai-body">
            {messages.length === 0 ? (
              <div className="ai-empty">
                <p style={{ color: "var(--text-2)", fontSize: 14, lineHeight: "22px" }}>
                  Ask about the pattern on your table, paste raw WhatsApp measurements to save a client, check fit traps before cutting, or draft a client quote.
                </p>
                <div className="ai-prompts">
                  {prompts.map((pr) => (
                    <button key={pr} type="button" className="ai-prompt" onClick={() => send(pr)}>
                      {pr}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="ai-thread">
                {messages.map((m) => (
                  <div key={m.id} className={`ai-msg ${m.role}`}>
                    <div className="ai-bubble">{m.content}</div>

                    {m.parsed?.fitAlerts && m.parsed.fitAlerts.length > 0 && (
                      <div className="ai-alerts">
                        {m.parsed.fitAlerts.map((a, i) => (
                          <div key={i} className="notice" style={{ padding: "8px 10px", fontSize: 12 }}>
                            <AlertTriangle size={14} strokeWidth={1.5} />
                            <span>{a}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {m.parsed?.chalkSteps && m.parsed.chalkSteps.length > 0 && (
                      <div className="ai-chalk">
                        <div className="ai-chalk-head">Chalk marks</div>
                        {m.parsed.chalkSteps.map((s, i) => (
                          <div className="ai-chalk-row" key={i}>
                            <div>
                              <div className="ai-chalk-lbl">{s.label}</div>
                              {s.note && <div className="ai-chalk-note">{s.note}</div>}
                            </div>
                            <span className="mono">{s.mark}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {m.parsed?.action && m.parsed.action.type !== "none" && (
                      <button
                        type="button"
                        className={`btn btn-sm ${m.applied ? "btn-secondary" : "btn-primary"}`}
                        style={{ alignSelf: "flex-start", marginTop: 6 }}
                        onClick={() => applyAction(m.id, m.parsed!.action!)}
                      >
                        {m.applied ? (
                          <>
                            <Check size={14} strokeWidth={1.5} />
                            Applied
                          </>
                        ) : (
                          <>
                            {m.parsed.action.type === "whatsapp_message" && <ExternalLink size={14} strokeWidth={1.5} />}
                            {m.parsed.action.label || "Apply in workshop"}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                ))}
                {loading && (
                  <div className="ai-msg assistant">
                    <div className="ai-bubble" style={{ color: "var(--text-3)" }}>
                      Working through the measurements…
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>
            )}
          </div>

          {error && (
            <div style={{ padding: "0 16px 8px" }}>
              <div className="notice" role="alert" style={{ padding: "8px 12px", fontSize: 12 }}>
                {error}
              </div>
            </div>
          )}

          <form
            className="ai-foot"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={toggleVoice}
              aria-label={listening ? "Stop voice input" : "Speak measurements"}
              title={listening ? "Stop listening" : "Speak measurements"}
              style={{ padding: "0 8px", color: listening ? "var(--negative)" : undefined }}
            >
              {listening ? <MicOff size={16} strokeWidth={1.5} /> : <Mic size={16} strokeWidth={1.5} />}
            </button>
            <input
              className="input"
              style={{ flex: 1, height: 36 }}
              placeholder={listening ? "Listening…" : "Ask or paste WhatsApp measurements"}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading || !input.trim()} aria-label="Send">
              <ArrowUp size={15} strokeWidth={1.5} />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
