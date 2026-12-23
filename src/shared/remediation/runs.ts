"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

export interface Task {
  id: string;
  ws: string;
  title: string;
  findingId: string;
  attentionId?: string;

  hosts: string[];

  systemIds?: string[];
  startedAt: number;
  durationMs: number;
  cancelledAt?: number;

  settled?: boolean;

  hidden?: boolean;
}
export type Run = Task;

export interface VerifiedFix {
  ws: string;
  findingId: string;
  hosts: number;
  at: number;
}

interface RunState {
  items: Task[];

  fixed: Record<string, string[]>;
  verified: VerifiedFix[];
}

const KEY = "hcc.tasks.v1";
const initial: RunState = { items: [], fixed: {}, verified: [] };
const NO_FIXES: RunState["fixed"] = initial.fixed;

let state = initial;
let loaded = false;
const listeners = new Set<() => void>();
const load = () => {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    state = raw ? { ...initial, ...JSON.parse(raw) } : initial;
  } catch {}
};
const get = () => {
  load();
  return state;
};
const getServer = () => initial;
const set = (update: (s: RunState) => RunState) => {
  load();
  state = update(state);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY && e.key !== null) return;
    loaded = false;
    load();
    listeners.forEach((l) => l());
  });
}
const useRunState = () => useSyncExternalStore(subscribe, get, getServer);

const hostWord = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "host" : "hosts"}`;

export const runDurationMs = (hosts: number) => Math.min(45_000, 12_000 + hosts * 3_000);

export function taskProgress(t: Task, realNow: number) {
  const end = t.cancelledAt ?? realNow;
  const p = Math.max(0, Math.min(1, (end - t.startedAt) / t.durationMs));
  const status: "running" | "done" | "cancelled" = t.cancelledAt && p < 1 ? "cancelled" : p >= 1 ? "done" : "running";
  const hostsDone = Math.floor(Math.max(0, Math.min(1, (p - 0.1) / 0.7)) * t.hosts.length);
  const step = p < 0.1 ? "Pre-flight checks" : p < 0.8 ? `Applying fix · ${hostsDone} of ${hostWord(t.hosts.length)}` : p < 1 ? "Waiting for check-in" : "Verified";
  return { p, status, hostsDone, step };
}

export const tasks = {
  start(t: Omit<Task, "id" | "startedAt">) {
    const task: Task = { ...t, id: `task-${Date.now().toString(36)}`, startedAt: Date.now() };
    set((s) => ({ ...s, items: [task, ...s.items].slice(0, 50) }));
    return task;
  },
  cancel: (id: string) => set((s) => ({ ...s, items: s.items.map((t) => (t.id === id ? { ...t, cancelledAt: Date.now() } : t)) })),

  settle(id: string) {
    const t = get().items.find((x) => x.id === id);
    if (!t || t.settled) return false;
    const verified = !t.cancelledAt && taskProgress(t, Date.now()).status === "done";
    set((s) => {
      const items = s.items.map((x) => (x.id === id ? { ...x, settled: true } : x));
      if (!verified) return { ...s, items };
      const ids = t.systemIds ?? [];
      const fixed = ids.length ? { ...s.fixed, [t.findingId]: [...new Set([...(s.fixed[t.findingId] ?? []), ...ids])] } : s.fixed;
      return { items, fixed, verified: [...s.verified, { ws: t.ws, findingId: t.findingId, hosts: t.hosts.length, at: Date.now() }] };
    });
    return verified;
  },

  clearFinished: (realNow: number) => set((s) => ({ ...s, items: s.items.map((t) => (taskProgress(t, realNow).status === "running" ? t : { ...t, hidden: true })) })),
  all: () => get().items,
};

export function useTasks(ws: string) {
  const all = useRunState().items;
  return useMemo(() => all.filter((t) => t.ws === ws && !t.hidden), [all, ws]);
}

export function useRuns(ws: string) {
  const all = useRunState().items;
  return useMemo(() => all.filter((t) => t.ws === ws), [all, ws]);
}

export function useRealNow(active: boolean, intervalMs = 500) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [active, intervalMs]);
  return now;
}

const inFlight = (t: Task) => !t.cancelledAt && !t.settled;

export const runInFlight = (findingId: string) => get().items.find((t) => t.findingId === findingId && inFlight(t));

export function useFindingRun(findingId: string | undefined) {
  const all = useRunState().items;
  const run = useMemo(() => (findingId ? all.find((t) => t.findingId === findingId && inFlight(t)) : undefined), [all, findingId]);
  const now = useRealNow(!!run);
  if (!run || !now) return null;
  const pct = Math.min(99, Math.round(taskProgress(run, now).p * 100));
  return { run, pct, label: `Fixing · ${pct}%` };
}

const panelListeners = new Set<() => void>();
export const runsPanel = {

  open: () => {
    panelListeners.forEach((l) => l());
    return panelListeners.size > 0;
  },
  on: (l: () => void) => {
    panelListeners.add(l);
    return () => {
      panelListeners.delete(l);
    };
  },
};

export function useRunsPanel() {
  const [open, setOpen] = useState(false);
  useEffect(() => runsPanel.on(() => setOpen(true)), []);
  return [open, setOpen] as const;
}

type FindingLike = { id: string; affectedSystemIds: readonly string[]; newlyAffectedSystemIds?: readonly string[] };

export function liveFinding<T extends FindingLike>(f: T | undefined, fixed: RunState["fixed"]): T | undefined {
  if (!f) return undefined;
  const gone = fixed[f.id];
  if (!gone?.length) return f;
  const out = new Set(gone);
  const affectedSystemIds = f.affectedSystemIds.filter((id) => !out.has(id));
  if (affectedSystemIds.length === f.affectedSystemIds.length) return f;
  if (affectedSystemIds.length === 0) return undefined;
  return { ...f, affectedSystemIds, ...(f.newlyAffectedSystemIds ? { newlyAffectedSystemIds: f.newlyAffectedSystemIds.filter((id) => !out.has(id)) } : {}) };
}

export function applyFixes<T extends FindingLike>(findings: readonly T[], fixed: RunState["fixed"]): T[] {
  if (fixed === NO_FIXES || !findings.some((f) => fixed[f.id]?.length)) return findings as T[];
  return findings.map((f) => liveFinding(f, fixed)).filter((f): f is T => !!f);
}

export function useFixes() {
  return useRunState().fixed;
}

export const currentFixes = () => get().fixed;

export function useLiveFindings<T extends FindingLike>(findings: readonly T[]): T[] {
  const fixed = useFixes();
  return useMemo(() => applyFixes(findings, fixed), [findings, fixed]);
}

export function verifiedFixes(ws?: string, list: VerifiedFix[] = get().verified) {
  const mine = ws ? list.filter((v) => v.ws === ws) : list;
  return { runs: mine.length, hosts: mine.reduce((n, v) => n + v.hosts, 0), findings: new Set(mine.map((v) => v.findingId)).size, list: mine };
}
export function useVerifiedFixes(ws?: string) {
  const list = useRunState().verified;
  return useMemo(() => verifiedFixes(ws, list), [ws, list]);
}

export type SettleHost = {
  findingById: (id: string) => FindingLike | undefined;

  attentionFor: (ws: string) => { id: string; action: { href: string } }[];
  closeAttention: (id: string) => void;
  toast: (t: { title: string; body?: string; tone?: "default" | "success" | "danger" }) => void;
};

export function useSettleRuns(host: SettleHost, ws: string, now: number) {
  const items = useTasks(ws);
  useEffect(() => {
    if (!now) return;
    for (const t of items) {
      if (t.settled || t.cancelledAt || taskProgress(t, now).status !== "done") continue;
      if (!tasks.settle(t.id)) continue;
      const close = new Set<string>(t.attentionId ? [t.attentionId] : []);
      const seed = host.findingById(t.findingId);
      if (seed && !liveFinding(seed, get().fixed)) host.attentionFor(t.ws).forEach((a) => a.action.href.includes(t.findingId) && close.add(a.id));
      close.forEach(host.closeAttention);
      const n = t.hosts.length;
      host.toast({ tone: "success", title: `Fixed on ${hostWord(n)}`, body: `${t.title}.${close.size ? ` Inbox ${close.size === 1 ? "item" : "items"} closed.` : ""}` });
    }
  }, [now, items, host]);
}

export type RunRow = {
  id: string;
  title: string;
  findingId: string;
  hosts: number;
  hostNames: string[];
  status: "running" | "done" | "cancelled";

  statusLabel: string;
  detail: string;
  p: number;
  startedAt: number;

  started: string;
};
const ago = (ms: number, at: number) =>
  ms < 60_000 ? "Just now" : ms < 3_600_000 ? `${Math.floor(ms / 60_000)} min ago` : ms < 86_400_000 ? `${Math.floor(ms / 3_600_000)} h ago` : new Date(at).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

export function useRunRows(ws: string): { rows: RunRow[]; running: number; ready: boolean } {
  const runs = useRuns(ws);
  const active = runs.some(inFlight);
  const now = useRealNow(active);
  return useMemo(() => {
    const rows = runs.map((t): RunRow => {
      const { p, status, step, hostsDone } = taskProgress(t, now || t.startedAt);
      return {
        id: t.id,
        title: t.title,
        findingId: t.findingId,
        hosts: t.hosts.length,
        hostNames: t.hosts,
        status,
        statusLabel: status === "running" ? `Running · ${Math.min(99, Math.round(p * 100))}%` : status === "done" ? "Fixed" : "Stopped",
        detail: status === "running" ? step : status === "done" ? `Verified on ${hostWord(t.hosts.length)}` : `Stopped after ${hostsDone} of ${hostWord(t.hosts.length)}`,
        p,
        startedAt: t.startedAt,
        started: now ? ago(now - t.startedAt, t.startedAt) : "",
      };
    });
    return { rows, running: rows.filter((r) => r.status === "running").length, ready: now > 0 };
  }, [runs, now]);
}
