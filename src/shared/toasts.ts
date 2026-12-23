"use client";

import { useEffect } from "react";

export const TOAST_REGION_ATTR = { "data-toasts": "" } as const;

export const TOAST_LIFE = 4500;
export const TOAST_LIFE_WITH_ACTION = 8000;
export const toastLife = (t: { action?: unknown }) => (t.action ? TOAST_LIFE_WITH_ACTION : TOAST_LIFE);

export interface ToastLike { title: string; body?: string; tone?: "default" | "success" | "danger"; action?: { label: string; run: () => void } }

const UNDO_KEY = "hcc.reset-undo.v1";
interface Snapshot { local: Record<string, string>; session: Record<string, string> }

export function clearWithUndo(keys: string[], prefixes: string[] = []) {
  try {
    const snap: Snapshot = { local: {}, session: {} };
    const doomed = new Set(keys);
    for (const k of Object.keys(localStorage)) if (prefixes.some((p) => k.startsWith(p))) doomed.add(k);
    for (const k of doomed) {
      const v = localStorage.getItem(k);
      if (v !== null) snap.local[k] = v;
      localStorage.removeItem(k);
    }
    for (const k of Object.keys(sessionStorage)) {
      const v = sessionStorage.getItem(k);
      if (v !== null && k !== UNDO_KEY) snap.session[k] = v;
    }
    sessionStorage.clear();
    sessionStorage.setItem(UNDO_KEY, JSON.stringify(snap));
  } catch {  }
}

let offered = false;

export function useResetUndoToast(toast: (t: ToastLike) => void) {
  useEffect(() => {
    if (offered) return;
    let snap: Snapshot | null = null;
    try {
      const raw = sessionStorage.getItem(UNDO_KEY);
      if (raw) { snap = JSON.parse(raw) as Snapshot; sessionStorage.removeItem(UNDO_KEY); }
    } catch {  }
    if (!snap) return;
    offered = true;
    const kept = snap;
    toast({
      title: "Sample data reset",
      body: "Pins, favorites, snoozes and recent pages are back to the sample set.",
      action: {
        label: "Undo",
        run: () => {
          try {
            for (const [k, v] of Object.entries(kept.local)) localStorage.setItem(k, v);
            for (const [k, v] of Object.entries(kept.session)) sessionStorage.setItem(k, v);
          } catch {  }
          window.location.reload();
        },
      },
    });
  }, [toast]);
}
