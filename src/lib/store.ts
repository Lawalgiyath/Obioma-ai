"use client";

import { useSyncExternalStore } from "react";
import type { Client, Measurements, Unit } from "./types";
import { SAMPLE_MEASUREMENTS } from "./types";

const KEY = "obioma.clients.v1";
const PREFS = "obioma.prefs.v1";

export interface Prefs {
  unit: Unit;
  seam: number; // inches
  fabricWidth: number; // inches
  credits: number;
  creditsMonth: string;
}

const monthKey = () => new Date().toISOString().slice(0, 7);

const DEFAULT_PREFS: Prefs = { unit: "in", seam: 0.5, fabricWidth: 45, credits: 5, creditsMonth: monthKey() };

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

let clientsCache: Client[] | null = null;
let prefsCache: Prefs | null = null;
const EMPTY: Client[] = [];

function readClients(): Client[] {
  if (typeof window === "undefined") return EMPTY;
  if (clientsCache) return clientsCache;
  try {
    const raw = window.localStorage.getItem(KEY);
    clientsCache = raw ? (JSON.parse(raw) as Client[]) : [];
  } catch {
    clientsCache = [];
  }
  return clientsCache;
}

function writeClients(list: Client[]) {
  clientsCache = list;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked; keep in memory */
  }
  emit();
}

function readPrefs(): Prefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  if (prefsCache) return prefsCache;
  try {
    const raw = window.localStorage.getItem(PREFS);
    const parsed = raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) } : DEFAULT_PREFS;
    // Monthly free credits reset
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

export function setPrefs(patch: Partial<Prefs>) {
  prefsCache = { ...readPrefs(), ...patch };
  try {
    window.localStorage.setItem(PREFS, JSON.stringify(prefsCache));
  } catch {
    /* ignore */
  }
  emit();
}

function subscribe(l: Listener) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) clientsCache = null;
    if (e.key === PREFS) prefsCache = null;
    if (e.key === KEY || e.key === PREFS) l();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useClients(): Client[] {
  return useSyncExternalStore(subscribe, readClients, () => EMPTY);
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, readPrefs, () => DEFAULT_PREFS);
}

/** True once the component is running in the browser with storage loaded. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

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
  const next = { ...c, last_updated: new Date().toISOString() };
  const idx = list.findIndex((x) => x.client_id === c.client_id);
  writeClients(idx === -1 ? [next, ...list] : list.map((x, i) => (i === idx ? next : x)));
}

export function deleteClient(id: string) {
  writeClients(readClients().filter((c) => c.client_id !== id));
}

export function addSampleClient(): string {
  const id = newClientId();
  saveClient({
    client_id: id,
    full_name: "Amaka Oba",
    phone_number: "2348031234567",
    notes: "Sample client. Iro and buba for a December wedding.",
    last_updated: new Date().toISOString(),
    measurements: { ...SAMPLE_MEASUREMENTS } as Measurements,
  });
  return id;
}

export function exportAll(): string {
  return JSON.stringify({ version: 1, exported_at: new Date().toISOString(), clients: readClients() }, null, 2);
}

export function importAll(json: string): number {
  const data = JSON.parse(json) as { clients?: Client[] };
  if (!Array.isArray(data.clients)) throw new Error("No clients found in this file");
  const existing = readClients();
  const byId = new Map(existing.map((c) => [c.client_id, c]));
  for (const c of data.clients) {
    if (c && typeof c.client_id === "string" && c.measurements) byId.set(c.client_id, c);
  }
  writeClients(Array.from(byId.values()));
  return data.clients.length;
}
