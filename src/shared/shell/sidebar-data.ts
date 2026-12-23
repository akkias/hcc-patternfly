"use client";

import { useEffect, useState } from "react";
import { liveClusterHealth, useLive, type LiveState } from "@a/data/stores";
import { consoleNow, FIXTURE_NOW } from "@a/data/seed/clock";
import { ATTENTION, CLUSTERS, FINDINGS, JOBS, LIVE_EVENT, SYSTEMS, systemsIn } from "@a/data/seed/records";
import type { Severity } from "@a/data/types";
import { DAY_MS, isStale, NO_CHECKIN_LABEL, NO_CHECKIN_PHRASE } from "@shared/metrics";
import { useLiveFindings } from "@shared/remediation/runs";
import { resolve } from "./model";
import type { Pin } from "./state";

export type Sev = "critical" | "important" | "moderate" | "low";

export type Signal = { sev: Sev; label: string };

const RANK: Record<Severity, number> = { critical: 0, important: 1, moderate: 2, low: 3 };
const status = (live: LiveState, id: string) => live.status[id]?.status ?? "new";

export function inboxOpen(ws: string, live: LiveState) {
  const items = ATTENTION.filter((a) => a.workspace === ws && status(live, a.id) !== "resolved").length;
  const fired = live.firedAt && LIVE_EVENT.workspace === ws && status(live, LIVE_EVENT.attention.id) !== "resolved" ? 1 : 0;
  return items + fired;
}

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export function useSidebarSignals(ws: string) {
  const live = useLive();
  const findings = useLiveFindings(FINDINGS);
  const nav: Record<string, Signal | undefined> = {};
  const crit = findings.filter((f) => f.workspace === ws && f.service === "rhel" && f.severity === "critical").length;
  if (crit) nav["rhel-security"] = nav["rhel-advisor"] = { sev: "critical", label: plural(crit, "critical recommendation") };
  const quiet = SYSTEMS.filter((s) => s.workspace === ws && isStale(s.lastSeen, FIXTURE_NOW)).length;
  if (quiet) nav["rhel-inventory"] = nav["rhel-systems"] = { sev: "moderate", label: `${plural(quiet, "system")} with ${NO_CHECKIN_PHRASE}` };
  const bad = CLUSTERS.filter((c) => c.workspace === ws && (liveClusterHealth(live, c.id)?.health ?? c.health) === "degraded").length;
  if (bad) nav["ocp-clusters"] = { sev: "critical", label: `${plural(bad, "cluster")} degraded` };
  return {
    inbox: inboxOpen(ws, live),
    nav,
    services: { rhel: nav["rhel-security"], openshift: nav["ocp-clusters"] } as Record<string, Signal | undefined>,
    live,
    findings,
  };
}

const LOOKED_KEY = "hcc-pf-shell.pins.looked";

const SINCE = FIXTURE_NOW - 21 * DAY_MS;
export function usePinLooked() {
  const [looked, setLooked] = useState<Record<string, number>>({});
  useEffect(() => { try { const v = localStorage.getItem(LOOKED_KEY); if (v) setLooked(JSON.parse(v)); } catch {  } }, []);
  return {
    at: (href: string) => looked[href] ?? SINCE,
    open: (href: string) => {
      const next = { ...looked, [href]: consoleNow() };
      setLooked(next);
      try { localStorage.setItem(LOOKED_KEY, JSON.stringify(next)); } catch {  }
    },
  };
}

export function pinWatch(pin: Pin, live: LiveState, looked: number, findings: typeof FINDINGS): { signal?: Signal; fresh?: number } {
  const [path, query = ""] = pin.href.split("?");
  const q = new URLSearchParams(query);
  const [, ws, svc] = path.split("/");
  if (path.endsWith("/advisor/recommendations")) {
    const sev = q.get("severity");
    return { fresh: findings.filter((f) => f.workspace === ws && f.service === svc && (!sev || f.severity === sev) && Date.parse(f.firstSeen) > looked).length };
  }
  if (path.endsWith("/job-explorer")) {
    const st = q.get("status");
    return { fresh: JOBS.filter((j) => j.workspace === ws && (!st || j.status === st) && Date.parse(j.startedAt) > looked).length };
  }
  const cluster = /\/clusters\/([^/]+)$/.exec(path)?.[1];
  if (cluster) {
    const l = liveClusterHealth(live, cluster);
    const health = l?.health ?? CLUSTERS.find((c) => c.id === cluster)?.health ?? "unknown";
    return {
      signal: health === "degraded" ? { sev: "critical", label: "Degraded" } : health === "warning" ? { sev: "important", label: "Warning" } : undefined,
      fresh: l && live.firedAt && live.firedAt > looked ? 1 : 0,
    };
  }
  const system = /\/inventory\/systems\/([^/]+)$/.exec(path)?.[1];
  if (system) {
    const s = SYSTEMS.find((x) => x.id === system);
    return { signal: s && isStale(s.lastSeen, FIXTURE_NOW) ? { sev: "moderate", label: NO_CHECKIN_LABEL } : undefined };
  }
  return {};
}

export type PinPreviewData = {
  title: string;

  meta: string;
  rows?: { label: string; sev?: Sev; note?: string }[];
  more?: { count: number; noun: string };
  health?: { sev?: Sev; label: string; lines: string[] };
  action: string;
};

export function pinPreview(pin: Pin, live: LiveState): PinPreviewData {
  const path = pin.href.split(/[?#]/)[0];
  const r = resolve(path);
  const where = r.service ? r.service.shortName : "Console";
  const base = { title: pin.label, meta: [pin.kind ?? "Page", where].join(" · "), action: "Open" };
  const cluster = CLUSTERS.find((c) => c.workspace === r.ws && (c.displayName === pin.label || c.name === pin.label));
  if (cluster) {
    const liveHealth = cluster.id === LIVE_EVENT.clusterId ? (live.firedAt ? (status(live, LIVE_EVENT.attention.id) === "resolved" ? "healthy" : "degraded") : null) : null;
    const health = liveHealth ?? cluster.health;
    const reason = liveHealth === "degraded" ? LIVE_EVENT.healthReason : cluster.healthReason;
    const up = cluster.nodes.length;
    return {
      ...base,
      health: {
        sev: health === "degraded" ? "critical" : health === "warning" ? "important" : undefined,
        label: health === "healthy" ? "Healthy" : health === "degraded" ? "Degraded" : health === "warning" ? "Warning" : "Unknown",
        lines: [reason, `${up} nodes · OpenShift ${cluster.version}`, `${cluster.provider} · ${cluster.region}`].filter(Boolean) as string[],
      },
      action: health === "healthy" ? "Open cluster" : "Investigate cluster",
    };
  }
  if (/advisor\/recommendations/.test(path) && r.service) {
    const svc = r.service.id === "openshift" ? "openshift" : "rhel";
    const list = FINDINGS.filter((f) => f.workspace === r.ws && f.service === svc).sort((a, b) => RANK[a.severity] - RANK[b.severity] || b.affectedSystemIds.length - a.affectedSystemIds.length);
    const important = /important|critical/i.test(pin.label) ? list.filter((f) => RANK[f.severity] <= RANK.important) : list;
    return {
      ...base,
      rows: important.slice(0, 3).map((f) => ({ label: f.title, sev: f.severity, note: `${f.affectedSystemIds.length} ${f.affectedSystemIds.length === 1 ? "system" : "systems"}` })),
      more: important.length > 3 ? { count: important.length - 3, noun: "recommendations" } : undefined,
      action: "Open the list",
    };
  }
  if (/inventory\/systems/.test(path)) {
    const n = systemsIn(r.ws).length;
    return { ...base, health: { label: `${n} systems`, lines: [`In ${r.wsName}`] }, action: "Open the list" };
  }
  return { ...base, health: { label: r.title, lines: r.crumbs.length > 1 ? [r.crumbs.map((c) => c.label).join(" › ")] : [] } };
}
