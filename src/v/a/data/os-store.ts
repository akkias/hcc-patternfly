"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createStore, live, liveStore, useLive } from "@a/data/stores";
import { ATTENTION, LIVE_EVENT, findingById } from "@a/data/seed/records";
import { FIXTURE_NOW } from "@a/data/seed/clock";
import type { AttentionItem, AttentionStatus, ServiceId } from "@a/data/types";
import { SEVERITY_RANK, consoleNow } from "@a/lib/utils";
import { clearWithUndo } from "@shared/toasts";

const local = () => (typeof window === "undefined" ? undefined : window.localStorage);

export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(FIXTURE_NOW);
  useEffect(() => {
    setNow(consoleNow());
    const id = window.setInterval(() => setNow(consoleNow()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

export interface Pin {
  href: string;
  title: string;
  kind: string;
  service: ServiceId | null;
}
const DEFAULT_PINS: Pin[] = [
  { href: "/production/rhel/advisor/recommendations?severity=important", title: "Important recommendations", kind: "Filtered list", service: "rhel" },
  { href: "/production/openshift/clusters/cl-ocp-west", title: "ocp-prod-west", kind: "Cluster", service: "openshift" },
  { href: "/production/ansible/analytics/job-explorer?status=failed", title: "Failed jobs", kind: "Filtered list", service: "ansible" },

  ...(process.env.NODE_ENV === "development"
    ? ([
        { href: "/stress/rhel/inventory/systems/sys-x-01", title: "ip-10-241-118-207.eu-central-1.compute.internal.northwind-industries-holdings.example.com", kind: "System", service: "rhel" },
        { href: "/stress/rhel/advisor/recommendations?severity=important", title: "Wichtige Empfehlungen für Produktionssysteme (ungelöst, mit Neustart)", kind: "Filtered list", service: "rhel" },
        { href: "/stress/openshift/clusters", title: "J", kind: "Page", service: "openshift" },
        ...Array.from({ length: 14 }, (_, i) => ({ href: `/stress/rhel/inventory/systems?tag=team-${i + 1}`, title: `Systems · Tag: team-${i + 1}`, kind: "Filtered list", service: "rhel" as const })),
        { href: "/one/rhel/inventory/systems", title: "Systems", kind: "Page", service: "rhel" },
      ] as Pin[])
    : []),
];
const pinStore = createStore<{ items: Pin[] }>("hcc.pins.v1", { items: DEFAULT_PINS }, local);
export function usePins(ws: string) {
  const all = useSyncExternalStore(pinStore.subscribe, pinStore.get, pinStore.getServer).items;
  return useMemo(() => all.filter((p) => p.href.startsWith(`/${ws}/`) || p.href === `/${ws}`), [all, ws]);
}
export const pins = {
  has: (href: string) => pinStore.get().items.some((p) => p.href === href),
  toggle(pin: Pin) {
    const had = pins.has(pin.href);
    pinStore.set((s) => ({ items: had ? s.items.filter((p) => p.href !== pin.href) : [...s.items, pin] }));
    return !had;
  },
  move(href: string, dir: -1 | 1) {
    pinStore.set((s) => {
      const i = s.items.findIndex((p) => p.href === href);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= s.items.length) return s;
      const items = [...s.items];
      [items[i], items[j]] = [items[j], items[i]];
      return { items };
    });
  },
  rename(href: string, title: string) {
    pinStore.set((s) => ({ items: s.items.map((p) => (p.href === href ? { ...p, title } : p)) }));
  },
};

interface Visit extends Pin {
  n: number;
}
const visitStore = createStore<{ by: Record<string, Visit> }>(
  "hcc.visits.v1",
  {
    by: {
      "/production/rhel/inventory/systems": { href: "/production/rhel/inventory/systems", title: "Systems", kind: "Page", service: "rhel", n: 9 },
      "/production/rhel/vulnerability/cves": { href: "/production/rhel/vulnerability/cves", title: "CVEs", kind: "Page", service: "rhel", n: 4 },
    },
  },
  local,
);
export function countVisit(pin: Pin) {
  visitStore.set((s) => ({ by: { ...s.by, [pin.href]: { ...pin, n: (s.by[pin.href]?.n ?? 0) + 1 } } }));
}
export function useFrequent(ws: string) {
  const by = useSyncExternalStore(visitStore.subscribe, visitStore.get, visitStore.getServer).by;
  return useMemo(() => Object.values(by).filter((v) => v.href.startsWith(`/${ws}/`) && v.n >= 4).sort((a, b) => b.n - a.n), [by, ws]);
}

const snoozeStore = createStore<{ until: Record<string, number> }>("hcc.snooze.v1", { until: {} }, local);
export const inbox = {
  done: (id: string) => live.setStatus(id, "resolved"),
  reopen: (id: string) => live.setStatus(id, "new"),
  acknowledge: (id: string) => live.setStatus(id, "acknowledged"),
  snooze: (id: string, until: number) => snoozeStore.set((s) => ({ until: { ...s.until, [id]: until } })),
  unsnooze: (id: string) =>
    snoozeStore.set((s) => {
      const { [id]: _, ...rest } = s.until;
      return { until: rest };
    }),
};

export type InboxState = "open" | "snoozed" | "done";
export interface InboxItem extends AttentionItem {
  status: AttentionStatus;
  state: InboxState;
  snoozedUntil?: number;

  fresh: boolean;
}

export function useInbox(ws: string): InboxItem[] {
  const liveState = useLive();
  const snooze = useSyncExternalStore(snoozeStore.subscribe, snoozeStore.get, snoozeStore.getServer).until;
  const now = useNow();
  return useMemo(() => {
    const base: AttentionItem[] = ATTENTION.filter((a) => a.workspace === ws);
    if (liveState.firedAt && ws === LIVE_EVENT.workspace) {
      base.unshift({ ...LIVE_EVENT.attention, updatedAt: new Date(liveState.firedAt).toISOString() });
    }
    return base
      .map((a) => {
        const status = liveState.status[a.id]?.status ?? "new";
        const until = snooze[a.id];
        const snoozed = !!until && until > now;
        const state: InboxState = status === "resolved" ? "done" : snoozed ? "snoozed" : "open";
        return { ...a, status, state, snoozedUntil: snoozed ? until : undefined, fresh: !!a.live };
      })
      .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }, [ws, liveState, snooze, now]);
}

export function useHeldInbox(ws: string) {
  const all = useInbox(ws);
  const [since] = useState(() => consoleNow());
  const [shown, setShown] = useState(false);
  return useMemo(() => {
    const late = (i: InboxItem) => !shown && i.fresh && Date.parse(i.updatedAt) > since;
    const held = all.filter(late).length;
    return { items: held ? all.filter((i) => !late(i)) : all, held, reveal: () => setShown(true) };
  }, [all, since, shown]);
}

import { tasks, taskProgress, useRealNow, useTasks, type Task } from "@shared/remediation/runs";
export { tasks, taskProgress, useRealNow, useTasks, type Task };

export const findingForTask = (t: Task) => findingById(t.findingId);

export function useAwaySince(ws: string) {
  const [since, setSince] = useState(FIXTURE_NOW - 16 * 3_600_000);
  useEffect(() => {
    try {
      const sk = `hcc.away.${ws}`;
      const held = Number(sessionStorage.getItem(sk));
      if (held) return setSince(held);
      const prev = Number(localStorage.getItem(`hcc.lastvisit.${ws}`)) || FIXTURE_NOW - 16 * 3_600_000;
      sessionStorage.setItem(sk, String(prev));
      localStorage.setItem(`hcc.lastvisit.${ws}`, String(consoleNow()));
      setSince(prev);
    } catch {}
  }, [ws]);
  return since;
}

export function usePeek() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get("peek");
  const set = useCallback(
    (key: string | null, replace = false) => {
      const next = new URLSearchParams(params.toString());
      if (key) next.set("peek", key);
      else next.delete("peek");
      const q = next.toString();
      const url = pathname + (q ? `?${q}` : "");
      if (replace || (current && key)) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    },
    [router, pathname, params, current],
  );
  return { current, open: (key: string) => set(key), close: () => set(null, true) };
}

function bus<T>() {
  const ls = new Set<(v: T) => void>();
  return {
    emit: (v: T) => ls.forEach((l) => l(v)),
    on: (l: (v: T) => void) => {
      ls.add(l);
      return () => {
        ls.delete(l);
      };
    },
  };
}
export interface Toast {
  id: number;
  title: string;
  body?: string;
  tone?: "default" | "success" | "danger";
  action?: { label: string; run: () => void };
}
let toastId = 0;
export const toastBus = bus<Toast>();
export const toast = (t: Omit<Toast, "id">) => toastBus.emit({ ...t, id: ++toastId });

export const remediationBus = bus<{ findingId: string; attentionId?: string; systemIds?: string[] }>();
export const planRemediation = remediationBus.emit;

export const notificationsBus = bus<void>();
export const openNotifications = () => notificationsBus.emit(undefined);

export type PaletteMode = "" | ">" | "@" | "?" | "/";
export const paletteBus = bus<{ mode?: PaletteMode }>();
export const openPalette = (mode: PaletteMode = "") => paletteBus.emit({ mode });

export function resetDemo() {

  clearWithUndo(["hcc.pins.v1", "hcc.visits.v1", "hcc.snooze.v1", "hcc.tasks.v1", "hcc.recents.v1", "hcc.favorites.v1", "hcc.sidebar-width", "hcc.welcome.v1", "hcc.integrations.v1"], ["hcc.lastvisit."]);
  liveStore.set((s) => s);
  window.location.reload();
}
