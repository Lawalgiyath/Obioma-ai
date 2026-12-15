"use client";

import { useSyncExternalStore } from "react";
import type { Client, ProfileType } from "./types";

export interface LivePatternPatch {
  princess?: boolean;
  sixPieces?: boolean;
  skirt?: boolean;
  sleeve?: boolean;
  trouser?: boolean;
  fabricWidth?: number;
  seam?: number;
}

export interface LiveWorkshopContext {
  page: string;
  activeClient?: Client | null;
  profileType?: ProfileType;
  pattern?: {
    view: string;
    pieces: string[];
    yards: number;
    efficiency: number;
    warnings: string[];
    princess?: boolean;
    sixPieces?: boolean;
    skirt?: boolean;
    sleeve?: boolean;
    trouser?: boolean;
  } | null;
}

let current: LiveWorkshopContext = { page: "workshop" };
const listeners = new Set<() => void>();
const patternActionListeners = new Set<(patch: LivePatternPatch) => void>();

export function setLiveContext(patch: Partial<LiveWorkshopContext>) {
  current = { ...current, ...patch };
  listeners.forEach((l) => l());
}

export function useLiveContext(): LiveWorkshopContext {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
}

export function onPatternPatch(fn: (patch: LivePatternPatch) => void) {
  patternActionListeners.add(fn);
  return () => {
    patternActionListeners.delete(fn);
  };
}

export function dispatchPatternPatch(patch: LivePatternPatch) {
  patternActionListeners.forEach((fn) => fn(patch));
}
