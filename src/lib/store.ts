"use client";

import { useSyncExternalStore } from "react";
import type { Client, Measurements, Order, Unit } from "./types";
import { SAMPLE_MALE_MEASUREMENTS, SAMPLE_MEASUREMENTS } from "./types";

const CLIENTS_KEY = "obioma.clients.v1";
const ORDERS_KEY = "obioma.orders.v1";
const PREFS_KEY = "obioma.prefs.v1";
const DELETED_KEY = "obioma.deleted.v1";

export interface Prefs {
  workshopName: string;
  city: string;
  phone: string;
  unit: Unit;
  seam: number;
  fabricWidth: number;
  credits: number;
  creditsMonth: string;
}

export type SyncStatus = "local" | "syncing" | "synced" | "error";

const monthKey = () => new Date().toISOString().slice(0, 7);

const DEFAULT_PREFS: Prefs = {
  workshopName: "",
  city: "",
  phone: "",
  unit: "in",
  seam: 0.5,
  fabricWidth: 45,
  credits: 5,
  creditsMonth: monthKey(),
};

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

let clientsCache: Client[] | null = null;
let ordersCache: Order[] | null = null;
let prefsCache: Prefs | null = null;
let syncStatus: SyncStatus = "local";
let lastSyncedAt: string | null = null;
let signedIn = false;
let syncTimer: ReturnType<typeof setTimeout> | null = null;

const EMPTY_CLIENTS: Client[] = [];
const EMPTY_ORDERS: Order[] = [];

function readDeleted(): { clients: string[]; orders: string[] } {
  if (typeof window === "undefined") return { clients: [], orders: [] };
  try {
    const raw = window.localStorage.getItem(DELETED_KEY);
    if (!raw) return { clients: [], orders: [] };
    const parsed = JSON.parse(raw) as { clients?: string[]; orders?: string[] };
    return { clients: parsed.clients ?? [], orders: parsed.orders ?? [] };
  } catch {
    return { clients: [], orders: [] };
  }
}

function writeDeleted(d: { clients: string[]; orders: string[] }) {
  try {
    window.localStorage.setItem(DELETED_KEY, JSON.stringify(d));
  } catch {
    /* ignore */
  }
}

function readClients(): Client[] {
  if (typeof window === "undefined") return EMPTY_CLIENTS;
  if (clientsCache) return clientsCache;
  try {
    const raw = window.localStorage.getItem(CLIENTS_KEY);
    clientsCache = raw ? (JSON.parse(raw) as Client[]) : [];
  } catch {
    clientsCache = [];
  }
  return clientsCache;
}

function writeClients(list: Client[], triggerSync = true) {
  clientsCache = list;
  try {
    window.localStorage.setItem(CLIENTS_KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked */
  }
  emit();
  if (triggerSync) scheduleSync();
}

function readOrders(): Order[] {
  if (typeof window === "undefined") return EMPTY_ORDERS;
  if (ordersCache) return ordersCache;
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    ordersCache = raw ? (JSON.parse(raw) as Order[]) : [];
  } catch {
    ordersCache = [];
  }
  return ordersCache;
}

function writeOrders(list: Order[], triggerSync = true) {
  ordersCache = list;
  try {
    window.localStorage.setItem(ORDERS_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
  emit();
  if (triggerSync) scheduleSync();
}

function readPrefs(): Prefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  if (prefsCache) return prefsCache;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    const parsed = raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) } : DEFAULT_PREFS;
    if (parsed.creditsMonth !== monthKey()) {
      parsed.credits = Math.max(parsed.credits, 5);
      parsed.creditsMonth = monthKey();
    }
    prefsCache = parsed;
  } catch {
    prefsCache = DEFAULT_PREFS;
  }
  return prefsCache;
}

export function setPrefs(patch: Partial<Prefs>, triggerSync = true) {
  prefsCache = { ...readPrefs(), ...patch };
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefsCache));
  } catch {
    /* ignore */
  }
  emit();
  if (triggerSync) scheduleSync();
}

/* ---------------- Cloud Sync ---------------- */

export function setAuthSyncEnabled(isSignedIn: boolean, workshopMeta?: { workshopName?: string; city?: string; phone?: string }) {
  const changed = signedIn !== isSignedIn;
  signedIn = isSignedIn;
  if (!isSignedIn) {
    syncStatus = "local";
    emit();
    return;
  }
  if (workshopMeta) {
    const cur = readPrefs();
    const patch: Partial<Prefs> = {};
    if (!cur.workshopName && workshopMeta.workshopName) patch.workshopName = workshopMeta.workshopName;
    if (!cur.city && workshopMeta.city) patch.city = workshopMeta.city;
    if (!cur.phone && workshopMeta.phone) patch.phone = workshopMeta.phone;
    if (Object.keys(patch).length > 0) setPrefs(patch, false);
  }
  if (changed) {
    void syncNow();
  }
}

function scheduleSync() {
  if (!signedIn || typeof window === "undefined" || !navigator.onLine) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    void syncNow();
  }, 700);
}

export async function syncNow(): Promise<boolean> {
  if (!signedIn || typeof window === "undefined" || !navigator.onLine) return false;
  syncStatus = "syncing";
  emit();
  try {
    const deleted = readDeleted();
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workshop: readPrefs(),
        clients: readClients(),
        orders: readOrders(),
        deletedClientIds: deleted.clients,
        deletedOrderIds: deleted.orders,
      }),
    });
    if (!res.ok) {
      if (res.status === 401) {
        signedIn = false;
        syncStatus = "local";
      } else {
        syncStatus = "error";
      }
      emit();
      return false;
    }
    const data = (await res.json()) as {
      workshop?: Partial<Prefs> | null;
      clients?: Client[];
      orders?: Order[];
    };
    writeDeleted({ clients: [], orders: [] });
    if (Array.isArray(data.clients)) writeClients(data.clients, false);
    if (Array.isArray(data.orders)) writeOrders(data.orders, false);
    if (data.workshop) setPrefs(data.workshop, false);
    syncStatus = "synced";
    lastSyncedAt = new Date().toISOString();
    emit();
    return true;
  } catch {
    syncStatus = "error";
    emit();
    return false;
  }
}

function subscribe(l: Listener) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CLIENTS_KEY) clientsCache = null;
    if (e.key === ORDERS_KEY) ordersCache = null;
    if (e.key === PREFS_KEY) prefsCache = null;
    if (e.key === CLIENTS_KEY || e.key === ORDERS_KEY || e.key === PREFS_KEY) l();
  };
  const onOnline = () => {
    if (signedIn) void syncNow();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("online", onOnline);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("online", onOnline);
  };
}

export function useClients(): Client[] {
  return useSyncExternalStore(subscribe, readClients, () => EMPTY_CLIENTS);
}

export function useOrders(): Order[] {
  return useSyncExternalStore(subscribe, readOrders, () => EMPTY_ORDERS);
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, readPrefs, () => DEFAULT_PREFS);
}

export function useSyncStatus(): { status: SyncStatus; lastSyncedAt: string | null } {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => `${syncStatus}|${lastSyncedAt ?? ""}`,
    () => "local|",
  );
  const [st, at] = snapshot.split("|");
  return { status: st as SyncStatus, lastSyncedAt: at || null };
}

export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/* ---------------- Client CRUD ---------------- */

export function getClient(id: string): Client | undefined {
  return readClients().find((c) => c.client_id === id);
}

export function newClientId(): string {
  const year = new Date().getFullYear();
  const n = readClients().length + 1;
  const rand = Math.floor(Math.random() * 90 + 10);
  return `NG-${year}-${String(n).padStart(3, "0")}${rand}`;
}

export function saveClient(c: Client) {
  const list = readClients();
  const next: Client = {
    ...c,
    profile_type: c.profile_type ?? "female",
    last_updated: new Date().toISOString(),
  };
  const idx = list.findIndex((x) => x.client_id === c.client_id);
  writeClients(idx === -1 ? [next, ...list] : list.map((x, i) => (i === idx ? next : x)));
}

export function deleteClient(id: string) {
  const d = readDeleted();
  if (!d.clients.includes(id)) writeDeleted({ ...d, clients: [...d.clients, id] });
  writeClients(readClients().filter((c) => c.client_id !== id));
}

export function addSampleClient(type: "female" | "male" = "female"): string {
  const id = newClientId();
  if (type === "male") {
    saveClient({
      client_id: id,
      full_name: "Tunde Bakare",
      phone_number: "2348094455123",
      profile_type: "male",
      notes: "Sample client. 3-piece navy cashmere Senator for Saturday naming ceremony.",
      last_updated: new Date().toISOString(),
      measurements: { ...SAMPLE_MALE_MEASUREMENTS } as Measurements,
    });
    return id;
  }
  saveClient({
    client_id: id,
    full_name: "Amaka Oba",
    phone_number: "2348031234567",
    profile_type: "female",
    notes: "Sample client. Fitted Ankara corset gown for a December wedding.",
    last_updated: new Date().toISOString(),
    measurements: { ...SAMPLE_MEASUREMENTS } as Measurements,
  });
  return id;
}

/* ---------------- Orders CRUD ---------------- */

export function newOrderId(): string {
  const year = new Date().getFullYear();
  const n = readOrders().length + 1;
  const rand = Math.floor(Math.random() * 90 + 10);
  return `ORD-${year}-${String(n).padStart(2, "0")}${rand}`;
}

export function saveOrder(o: Order) {
  const list = readOrders();
  const next: Order = { ...o, updated_at: new Date().toISOString() };
  const idx = list.findIndex((x) => x.order_id === o.order_id);
  writeOrders(idx === -1 ? [next, ...list] : list.map((x, i) => (i === idx ? next : x)));
}

export function deleteOrder(id: string) {
  const d = readDeleted();
  if (!d.orders.includes(id)) writeDeleted({ ...d, orders: [...d.orders, id] });
  writeOrders(readOrders().filter((o) => o.order_id !== id));
}

/* ---------------- Backup Export / Import ---------------- */

export function exportAll(): string {
  return JSON.stringify(
    {
      version: 2,
      exported_at: new Date().toISOString(),
      workshop: readPrefs(),
      clients: readClients(),
      orders: readOrders(),
    },
    null,
    2,
  );
}

export function importAll(json: string): { clients: number; orders: number } {
  const data = JSON.parse(json) as { clients?: Client[]; orders?: Order[] };
  if (!Array.isArray(data.clients) && !Array.isArray(data.orders)) {
    throw new Error("No clients or orders found in this file");
  }
  let cCount = 0;
  let oCount = 0;
  if (Array.isArray(data.clients)) {
    const byId = new Map(readClients().map((c) => [c.client_id, c]));
    for (const c of data.clients) {
      if (c && typeof c.client_id === "string" && c.measurements) {
        byId.set(c.client_id, c);
        cCount++;
      }
    }
    writeClients(Array.from(byId.values()));
  }
  if (Array.isArray(data.orders)) {
    const byId = new Map(readOrders().map((o) => [o.order_id, o]));
    for (const o of data.orders) {
      if (o && typeof o.order_id === "string" && o.title) {
        byId.set(o.order_id, o);
        oCount++;
      }
    }
    writeOrders(Array.from(byId.values()));
  }
  return { clients: cCount, orders: oCount };
}
