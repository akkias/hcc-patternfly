"use client";

import { useSyncExternalStore } from "react";
import { createStore } from "@a/data/stores";

export type Pin = { href: string; label: string; kind?: string };
export type ShellState = { folded: boolean; width: number; askOpen: boolean; pins: Pin[] };

export const SIDEBAR_WIDTH = { min: 224, default: 256, max: 400 } as const;

const initial: ShellState = {
  folded: false,
  width: SIDEBAR_WIDTH.default,
  askOpen: false,
  pins: [

    { href: "/production/rhel/advisor/recommendations?severity=important", label: "Important recommendations", kind: "Saved view" },
    { href: "/production/openshift/clusters/cl-ocp-west", label: "ocp-prod-west", kind: "Cluster" },
    { href: "/production/ansible/analytics/job-explorer?status=failed", label: "Failed jobs", kind: "Saved view" },
  ],
};

export const shellStore = createStore<ShellState>("hcc-pf-shell.v1", initial, () => (typeof window === "undefined" ? undefined : window.localStorage));

export function useShell() {
  return useSyncExternalStore(shellStore.subscribe, shellStore.get, shellStore.getServer);
}

export const shell = {
  setFolded: (folded: boolean) => shellStore.set((s) => ({ ...s, folded })),
  toggleFolded: () => shellStore.set((s) => ({ ...s, folded: !s.folded })),
  setWidth: (width: number) => shellStore.set((s) => ({ ...s, width: Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, Math.round(width))) })),
  setAsk: (askOpen: boolean) => shellStore.set((s) => ({ ...s, askOpen })),
  toggleAsk: () => shellStore.set((s) => ({ ...s, askOpen: !s.askOpen })),
  togglePin: (pin: Pin) => shellStore.set((s) => ({ ...s, pins: s.pins.some((p) => p.href === pin.href) ? s.pins.filter((p) => p.href !== pin.href) : [...s.pins, pin] })),
  movePin: (from: number, to: number) => shellStore.set((s) => { const pins = [...s.pins]; const [p] = pins.splice(from, 1); pins.splice(to, 0, p); return { ...s, pins }; }),
};
