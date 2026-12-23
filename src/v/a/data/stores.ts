"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_FAVORITES } from "@a/data/seed/services";
import { LIVE_EVENT, RECENT_SEED } from "@a/data/seed/records";
import { consoleNow } from "@a/data/seed/clock";
import type { AttentionStatus, RecentEntry, ServiceId, WorkspaceId } from "@a/data/types";

export function createStore<T>(key: string, initial: T, storage: () => Storage | undefined) {
  let state = initial;
  let loaded = false;
  const listeners = new Set<() => void>();
  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = storage()?.getItem(key);
      if (raw) { const v = JSON.parse(raw); state = Array.isArray(initial) ? (Array.isArray(v) ? v : initial) : { ...initial, ...v }; }
    } catch {}
  };
  const persist = () => {
    try {
      storage()?.setItem(key, JSON.stringify(state));
    } catch {}
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key !== key) return;
      loaded = false;
      load();
      listeners.forEach((l) => l());
    });
  }
  return {
    get: () => {
      load();
      return state;
    },
    getServer: () => initial,
    set(update: (s: T) => T) {
      load();
      state = update(state);
      persist();
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export interface LiveState {
  firedAt: number | null;

  status: Record<string, { status: AttentionStatus; at: number }>;
  opened: Record<string, number>;
  readNotifications: string[];

  unreadNotifications: string[];

  dismissedNotifications: string[];
}
const liveInitial: LiveState = { firedAt: null, status: {}, opened: {}, readNotifications: [], unreadNotifications: [], dismissedNotifications: [] };
export const liveStore = createStore<LiveState>("hcc.live.v1", liveInitial, () =>
  typeof window === "undefined" ? undefined : window.sessionStorage,
);
export function useLive() {
  return useSyncExternalStore(liveStore.subscribe, liveStore.get, liveStore.getServer);
}
export const live = {
  fire: () => liveStore.set((s) => (s.firedAt ? s : { ...s, firedAt: consoleNow() })),
  reset: () => liveStore.set(() => ({ ...liveInitial })),
  setStatus: (id: string, status: AttentionStatus) =>
    liveStore.set((s) => ({ ...s, status: { ...s.status, [id]: { status, at: consoleNow() } } })),
  markOpened: (id: string) => liveStore.set((s) => (s.opened[id] ? s : { ...s, opened: { ...s.opened, [id]: consoleNow() } })),
  markRead: (ids: string[]) =>
    liveStore.set((s) => ({
      ...s,
      readNotifications: Array.from(new Set([...s.readNotifications, ...ids])),
      unreadNotifications: (s.unreadNotifications ?? []).filter((id) => !ids.includes(id)),
    })),
  markUnread: (ids: string[]) =>
    liveStore.set((s) => ({
      ...s,
      readNotifications: s.readNotifications.filter((id) => !ids.includes(id)),
      unreadNotifications: Array.from(new Set([...(s.unreadNotifications ?? []), ...ids])),
    })),
  dismiss: (ids: string[]) =>
    liveStore.set((s) => ({ ...s, dismissedNotifications: Array.from(new Set([...(s.dismissedNotifications ?? []), ...ids])) })),
  undismiss: (ids: string[]) =>
    liveStore.set((s) => ({ ...s, dismissedNotifications: (s.dismissedNotifications ?? []).filter((id) => !ids.includes(id)) })),
};

export function liveClusterHealth(state: LiveState, clusterId: string) {
  if (clusterId !== LIVE_EVENT.clusterId || !state.firedAt) return null;
  const st = state.status[LIVE_EVENT.attention.id]?.status ?? "new";
  if (st === "resolved") return { health: "healthy" as const, reason: "Recovered: etcd member cp-west-1 rejoined", status: st };
  return { health: "degraded" as const, reason: LIVE_EVENT.healthReason, status: st };
}

type RecentState = Record<string, RecentEntry[]>;
export const recentStore = createStore<RecentState>("hcc.recents.v1", RECENT_SEED as RecentState, () =>
  typeof window === "undefined" ? undefined : window.localStorage,
);
export function useRecents(ws: string) {
  const all = useSyncExternalStore(recentStore.subscribe, recentStore.get, recentStore.getServer);
  return all[ws] ?? [];
}
const stripFrom = (href: string) => href.replace(/([?&])from=[^&]*(&|$)/, (_, a, b) => (b ? a : "")).replace(/[?&]$/, "");
export function recordVisit(ws: WorkspaceId | string, entry: Omit<RecentEntry, "at">) {
  const href = stripFrom(entry.href);
  recentStore.set((s) => {
    const list = (s[ws] ?? []).filter((e) => e.href !== href);
    return { ...s, [ws]: [{ ...entry, href, at: consoleNow() }, ...list].slice(0, 8) };
  });
}

export const favoriteStore = createStore<{ ids: ServiceId[] }>("hcc.favorites.v1", { ids: DEFAULT_FAVORITES }, () =>
  typeof window === "undefined" ? undefined : window.localStorage,
);
export function useFavorites() {
  return useSyncExternalStore(favoriteStore.subscribe, favoriteStore.get, favoriteStore.getServer).ids;
}
export function toggleFavorite(id: ServiceId) {
  favoriteStore.set((s) => ({ ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id] }));
}

let pendingFocus: "heading" | null = null;
export const focusAfterNav = {
  request: () => {
    pendingFocus = "heading";
  },
  take: () => {
    const p = pendingFocus;
    pendingFocus = null;
    return p;
  },
};

export const guideStore = createStore<{ done: Record<string, string[]>; hidden: Record<string, boolean> }>("hcc.getstarted.v1", { done: {}, hidden: {} }, () =>
  typeof window === "undefined" ? undefined : window.localStorage,
);
export function useGuideState() {
  return useSyncExternalStore(guideStore.subscribe, guideStore.get, guideStore.getServer);
}
export const guide = {
  toggle(ws: string, key: string) {
    guideStore.set((s) => {
      const cur = s.done[ws] ?? [];
      return { ...s, done: { ...s.done, [ws]: cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key] } };
    });
  },
  setHidden(ws: string, hidden: boolean) {
    guideStore.set((s) => ({ ...s, hidden: { ...s.hidden, [ws]: hidden } }));
  },
};
