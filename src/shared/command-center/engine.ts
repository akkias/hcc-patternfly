import { useSyncExternalStore } from "react";
import { NO_CHECKIN_PHRASE, STALE_DAYS, isStale, staleFilterLabel } from "../metrics";

export type Severity = "critical" | "important" | "moderate" | "low";
export type Health = "healthy" | "warning" | "degraded" | "unknown";
export type Kind = "system" | "cluster" | "finding" | "cve" | "job";

export interface CCSystem { id: string; workspace: string; hostname: string; os: string; role: string; lastSeen: string; tags: string[]; clusterId?: string; ipv4: string }
export interface CCCluster { id: string; workspace: string; displayName: string; type: string; version: string; provider: string; region: string; health: Health; healthReason?: string; nodes: { name: string; status: string; role: string }[]; cpuUsedPct: number; memUsedPct: number }
export interface CCFinding { id: string; workspace: string; title: string; severity: Severity; category: string; summary: string; affectedSystemIds: string[]; newlyAffectedSystemIds: string[]; rebootRequired: boolean; playbook: boolean; relatedCveIds: string[] }
export interface CCCve { id: string; title: string; severity: Severity; cvss: number; rhelSystems: Partial<Record<string, string[]>>; clusters: Partial<Record<string, string[]>> }
export interface CCJob { id: string; workspace: string; number: number; template: string; status: string; startedAt: string; durationSec: number; inventory: string; failedHost?: string; message?: string }
export interface CCData { systems: CCSystem[]; clusters: CCCluster[]; findings: CCFinding[]; cves: CCCve[]; jobs: CCJob[] }

export const SEV_ORDER: Severity[] = ["critical", "important", "moderate", "low"];
export const SEV_RANK: Record<Severity, number> = { critical: 0, important: 1, moderate: 2, low: 3 };
export const SEV_LABEL: Record<Severity, string> = { critical: "Critical", important: "Important", moderate: "Moderate", low: "Low" };
const DAY = 86_400_000;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

function nearlySame(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return true;
  const rest = (x: string, y: string) => x === y;
  return (
    rest(a.slice(i + 1), b.slice(i + 1)) ||
    rest(a.slice(i + 1), b.slice(i)) ||
    rest(a.slice(i), b.slice(i + 1)) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(a.slice(i + 2), b.slice(i + 2)))
  );
}

function subsequence(text: string, q: string) {
  let ti = 0, first = -1, last = -1;
  for (const ch of q) {
    ti = text.indexOf(ch, ti);
    if (ti < 0) return 0;
    if (first < 0) first = ti;
    last = ti++;
  }
  const spread = (last - first + 1) / q.length;
  return spread <= 3 ? 30 - spread * 4 : 0;
}

export function matchScore(label: string, q: string): number {
  const L = label.toLowerCase();
  const Q = q.toLowerCase().trim();
  if (!Q) return 0;
  if (L === Q) return 100;
  if (L.startsWith(Q)) return 88;
  const words = L.split(/[\s\-_.·/›:]+/).filter(Boolean);
  if (words.some((w) => w.startsWith(Q))) return 74;
  if (L.includes(Q)) return 60;
  const nl = norm(L), nq = norm(Q);
  if (nq.length >= 2 && nl.includes(nq)) return 56;
  if (nq.length >= 4 && words.some((w) => nearlySame(w, Q) || (w.length > Q.length && nearlySame(w.slice(0, Q.length), Q)))) return 40;
  if (nq.length >= 3) return subsequence(nl, nq);
  return 0;
}

export function haystackScore(fields: string[], q: string): number {
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length < 2) return 0;
  const hay = fields.join(" ").toLowerCase();
  const hayWords = hay.split(/[\s\-_.·/›:,]+/).filter(Boolean);
  const hit = (t: string) => hay.includes(t) || (t.length >= 4 && hayWords.some((w) => nearlySame(w, t)));
  return tokens.every(hit) ? 30 : 0;
}

export function matchRanges(label: string, q: string): [number, number][] {
  const Q = q.trim().toLowerCase();
  if (!Q) return [];
  const L = label.toLowerCase();
  const at = L.indexOf(Q);
  if (at >= 0) return [[at, at + Q.length]];
  const out: [number, number][] = [];
  for (const t of Q.split(/\s+/).filter((x) => x.length > 1)) {
    const i = L.indexOf(t);
    if (i >= 0) out.push([i, i + t.length]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

export type Filter =
  | { key: "severity"; value: Severity; match: string }
  | { key: "stale"; days: number; match: string }
  | { key: "workspace"; value: string; name: string; match: string }
  | { key: "tag"; value: string; match: string }
  | { key: "os"; value: string; match: string }
  | { key: "health"; value: Health | "unhealthy"; match: string }
  | { key: "type"; value: string; match: string }
  | { key: "status"; value: "failed" | "running" | "successful"; match: string }
  | { key: "category"; value: string; match: string }
  | { key: "fixable"; match: string }
  | { key: "reboot"; match: string }
  | { key: "newly"; match: string }
  | { key: "cvss"; min: number; match: string };

export interface Parsed {
  kind?: Kind;

  named: boolean;
  filters: Filter[];
  question: boolean;

  intent: "count" | "list" | null;

  rest: string;
}

const KIND_WORDS: [RegExp, Kind][] = [
  [/\b(rhel )?(systems?|hosts?|servers?|machines?|vms?|boxes)\b/, "system"],
  [/\b(clusters?|openshift clusters?)\b/, "cluster"],
  [/\b(cves?|vulnerabilit(y|ies))\b/, "cve"],
  [/\b(recommendations?|findings?|advisor( issues)?|advisories|issues|rules)\b/, "finding"],
  [/\b(jobs?|job runs?|playbook runs?|automation runs?|runs)\b/, "job"],
];
export const KIND_NOUN: Record<Kind, [string, string]> = {
  system: ["system", "systems"],
  cluster: ["cluster", "clusters"],
  finding: ["recommendation", "recommendations"],
  cve: ["CVE", "CVEs"],
  job: ["job run", "job runs"],
};

export const QUESTION_RE = /^(how|why|what|when|where|who|which|can|could|should|is|are|does|do|did|show me|list|count|tell me|any)\b/i;
export const isQuestion = (q: string) => /\?\s*$/.test(q) || QUESTION_RE.test(q.trim());

const STOP = new Set(["the", "a", "an", "in", "on", "of", "for", "with", "that", "are", "is", "my", "me", "show", "list", "all", "any", "which", "what", "how", "many", "much", "count", "number", "do", "i", "have", "there", "we", "our", "and", "to", "by", "than", "more", "over", "above", "under", "please", "find", "get", "tell", "about", "currently", "right", "now", "workspace", "have", "has", "got", "it", "they", "their"]);

export function parseQuery(raw: string, ctx: { ws: string; workspaces: { id: string; name: string }[]; tags: string[] }): Parsed {
  const original = raw.trim();
  let s = " " + original.toLowerCase().replace(/[?!.,]+/g, " ") + " ";
  const filters: Filter[] = [];
  const take = (re: RegExp, f: (m: RegExpMatchArray) => Filter | null) => {
    const m = s.match(re);
    if (!m) return;
    const filter = f(m);
    if (!filter) return;
    filters.push(filter);
    s = s.replace(m[0], " ");
  };

  const orig = (m: RegExpMatchArray) => m[0].trim();

  take(/\b(not|n't|haven'?t been|hasn'?t been)\s*(been\s+)?seen\s+(in|for)\s+(the\s+)?(last\s+|past\s+)?(\d+)\s*(d|days?|h|hours?|w|weeks?)\b/, (m) => {
    const n = Number(m[6]);
    const unit = m[7][0];
    return { key: "stale", days: unit === "h" ? n / 24 : unit === "w" ? n * 7 : n, match: orig(m) };
  });
  take(/\b(not seen|unseen|silent|quiet)\s+(for|in|since)?\s*(over\s+)?(a|one|1)\s+(day|week)\b/, (m) => ({ key: "stale", days: m[5] === "week" ? 7 : 1, match: orig(m) }));
  take(/\b(aren'?t|are not|isn'?t|is not|not|stopped|have stopped|no longer)\s+(checking[\s-]?in|reporting|checked in|phoning home)\b|\b(stale|offline|unreachable|not checking[\s-]?in|missing check-?ins?)\b/, (m) => ({ key: "stale", days: STALE_DAYS, match: orig(m) }));

  take(/\b(critical|important|high|moderate|medium|low)(\s+severity|\s+risk)?\b/, (m) => {
    const w = m[1];
    const value: Severity = w === "high" ? "important" : w === "medium" ? "moderate" : (w as Severity);
    return { key: "severity", value, match: orig(m) };
  });

  take(/\bcvss\s*(score\s*)?(above|over|>=?|at least|greater than|of)?\s*(\d+(\.\d+)?)\b/, (m) => ({ key: "cvss", min: Number(m[3]), match: orig(m) }));

  const wsAlias: [RegExp, string][] = [
    [/\b(prod|production)\b/, "production"],
    [/\b(staging|stage|stg)\b/, "staging"],
    [/\b(retail|edge|apac|retail edge)( apac)?\b/, "retail-edge-apac"],
  ];
  for (const [re, id] of wsAlias) {
    const w = ctx.workspaces.find((x) => x.id === id);
    if (w) take(re, (m) => ({ key: "workspace", value: w.id, name: w.name, match: orig(m) }));
  }

  take(/\brhel\s?(\d+)(\.(\d+))?\b/, (m) => ({ key: "os", value: `RHEL ${m[1]}${m[3] ? "." + m[3] : ""}`, match: orig(m) }));

  take(/\b(degraded|unhealthy|warning|warnings|healthy|unknown health|unknown)\b/, (m) => {
    const w = m[1];
    const value = w.startsWith("warning") ? "warning" : w === "unknown health" ? "unknown" : (w as Health | "unhealthy");
    return { key: "health", value, match: orig(m) };
  });
  take(/\b(rosa|aro|ocp)\b/, (m) => ({ key: "type", value: m[1].toUpperCase(), match: orig(m) }));

  take(/\b(failed|failing|failures?|broken)\b/, (m) => ({ key: "status", value: "failed", match: orig(m) }));
  take(/\b(running|in progress)\b/, (m) => ({ key: "status", value: "running", match: orig(m) }));
  take(/\b(successful|succeeded|passed|green)\b/, (m) => ({ key: "status", value: "successful", match: orig(m) }));

  take(/\b(security|availability|stability|performance)\b/, (m) => ({ key: "category", value: m[1][0].toUpperCase() + m[1].slice(1), match: orig(m) }));
  take(/\b(fixable|with (a )?playbooks?|auto-?fixable|can be fixed)\b/, (m) => ({ key: "fixable", match: orig(m) }));
  take(/\b(need(s|ing)? (a )?reboot|reboot required|requires? (a )?reboot)\b/, (m) => ({ key: "reboot", match: orig(m) }));
  take(/\b(newly affected|new)\b/, (m) => ({ key: "newly", match: orig(m) }));

  let kind: Kind | undefined;
  let named = false;
  for (const [re, k] of KIND_WORDS) {
    const m = s.match(re);
    if (m) { kind = k; named = true; s = s.replace(m[0], " "); break; }
  }

  const roleAlias: Record<string, string> = { database: "db", databases: "db", postgres: "db", postgresql: "db", webservers: "web", workers: "worker", bastions: "ssh", bastion: "ssh" };
  const tagSet = new Set(ctx.tags.map((t) => t.toLowerCase()));
  for (const word of s.split(/\s+/).filter(Boolean)) {
    const t = roleAlias[word] ?? (word.endsWith("s") && tagSet.has(word.slice(0, -1)) ? word.slice(0, -1) : word);
    if (tagSet.has(t) && !STOP.has(word) && !filters.some((f) => f.key === "tag" && f.value === t)) {
      const m = s.match(new RegExp(`\\b${word}\\b`));
      if (m) { filters.push({ key: "tag", value: t, match: word }); s = s.replace(m[0], " "); }
    }
  }

  if (!kind && filters.length) {
    const has = (k: Filter["key"]) => filters.some((f) => f.key === k);
    kind = has("stale") || has("os") || has("tag") ? "system"
      : has("health") || has("type") ? "cluster"
      : has("status") ? "job"
      : has("cvss") ? "cve"
      : has("fixable") || has("category") || has("reboot") || has("newly") ? "finding"
      : undefined;
  }

  const lower = original.toLowerCase();
  const intent: Parsed["intent"] = /\b(how many|count|number of|how much)\b/.test(lower) ? "count" : /^(which|what|show|list|any|are there|do we have|find)\b/.test(lower) ? "list" : null;
  const rest = s.split(/\s+/).filter((w) => w && !STOP.has(w) && !/^(aren'?t|isn'?t|not|being|been|seen|days?|hours?|last|past|in|since|ago|right|now|today)$/.test(w)).join(" ");
  return { kind, named, filters, question: isQuestion(original), intent, rest };
}

export function removeFilterText(query: string, f: Filter) {
  const i = query.toLowerCase().indexOf(f.match.toLowerCase());
  if (i < 0) return query;
  return (query.slice(0, i) + query.slice(i + f.match.length)).replace(/\s{2,}/g, " ").trim();
}

export function filterLabel(f: Filter, kind?: Kind): string {
  switch (f.key) {

    case "severity": return kind === "system" && f.value !== "critical" ? `${SEV_LABEL[f.value]} or worse` : SEV_LABEL[f.value];
    case "stale": return staleFilterLabel(f.days);
    case "workspace": return f.name;
    case "tag": return `Tag: ${f.value}`;
    case "os": return f.value;
    case "health": return f.value === "unhealthy" ? "Not healthy" : f.value[0].toUpperCase() + f.value.slice(1);
    case "type": return f.value;
    case "status": return f.value[0].toUpperCase() + f.value.slice(1);
    case "category": return f.value;
    case "fixable": return "Has a playbook";
    case "reboot": return "Needs reboot";
    case "newly": return "Newly affected";
    case "cvss": return `CVSS ${f.min}+`;
  }
}

export interface Facts {
  findingsFor(systemId: string): CCFinding[];
  worstFor(systemId: string): Severity | undefined;
  cvesFor(ws: string, systemId: string): CCCve[];
  isStale(s: CCSystem, days?: number): boolean;
  extraTags(systemId: string): string[];
}

export function makeFacts(data: CCData, now: number, extraTags: Record<string, string[]>): Facts {
  const bySystem = new Map<string, CCFinding[]>();
  for (const f of data.findings) for (const id of f.affectedSystemIds) bySystem.set(id, [...(bySystem.get(id) ?? []), f]);

  const cveWorst = new Map<string, Severity>();
  for (const c of data.cves) for (const ids of Object.values(c.rhelSystems)) for (const id of ids ?? []) {
    const cur = cveWorst.get(id);
    if (!cur || SEV_RANK[c.severity] < SEV_RANK[cur]) cveWorst.set(id, c.severity);
  }
  return {
    findingsFor: (id) => [...(bySystem.get(id) ?? [])].sort((a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity]),
    worstFor: (id) => {
      const f = [...(bySystem.get(id) ?? [])].sort((a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity])[0]?.severity;
      const c = cveWorst.get(id);
      return !f ? c : !c ? f : SEV_RANK[f] <= SEV_RANK[c] ? f : c;
    },
    cvesFor: (ws, id) => data.cves.filter((c) => c.rhelSystems[ws]?.includes(id)),

    isStale: (s, days = STALE_DAYS) => isStale(s.lastSeen, now, days),
    extraTags: (id) => extraTags[id] ?? [],
  };
}

export interface FilteredList {
  kind: Kind;
  ws: string;
  wsName: string;
  items: { id: string; label: string; severity?: Severity }[];
  total: number;

  phrase: string;

  href: string;
  exact: boolean;
}

export function runFilters(p: Parsed, data: CCData, facts: Facts, ctx: { ws: string; workspaces: { id: string; name: string }[] }): FilteredList | null {
  const kind = p.kind;
  if (!kind) return null;
  const wsF = p.filters.find((f) => f.key === "workspace") as Extract<Filter, { key: "workspace" }> | undefined;
  const ws = wsF?.value ?? ctx.ws;
  const wsName = ctx.workspaces.find((w) => w.id === ws)?.name ?? ws;
  const get = <K extends Filter["key"]>(k: K) => p.filters.filter((f) => f.key === k) as Extract<Filter, { key: K }>[];
  const sev = get("severity")[0]?.value;
  const params = new URLSearchParams();
  let exact = true;
  let items: FilteredList["items"] = [];
  let base = "";

  if (kind === "system") {
    base = "rhel/inventory/systems";
    let xs = data.systems.filter((s) => s.workspace === ws);
    const stale = get("stale")[0];
    if (stale) xs = xs.filter((s) => facts.isStale(s, stale.days));
    if (sev) xs = xs.filter((s) => { const w = facts.worstFor(s.id); return !!w && SEV_RANK[w] <= SEV_RANK[sev]; });
    for (const t of get("tag")) xs = xs.filter((s) => s.tags.includes(t.value) || facts.extraTags(s.id).includes(t.value) || s.role.toLowerCase().includes(t.value));
    const os = get("os")[0];
    if (os) xs = xs.filter((s) => s.os.startsWith(os.value));
    xs.sort((a, b) => (SEV_RANK[facts.worstFor(a.id) ?? "low"] + (facts.worstFor(a.id) ? 0 : 1)) - (SEV_RANK[facts.worstFor(b.id) ?? "low"] + (facts.worstFor(b.id) ? 0 : 1)) || a.hostname.localeCompare(b.hostname, undefined, { numeric: true }));
    items = xs.map((s) => ({ id: s.id, label: s.hostname, severity: facts.worstFor(s.id) }));
    const tag = get("tag")[0];
    if (tag) params.set("tag", tag.value);
    if (stale) params.set("stale", String(stale.days));
    if (sev) params.set("severity", sev);
    if (os) params.set("os", os.value);

    exact = get("tag").length <= 1 && (!stale || Number.isInteger(stale.days));
  } else if (kind === "cluster") {
    base = "openshift/clusters";
    let xs = data.clusters.filter((c) => c.workspace === ws);
    const h = get("health")[0];
    if (h) xs = xs.filter((c) => (h.value === "unhealthy" ? c.health !== "healthy" : c.health === h.value));
    const t = get("type")[0];
    if (t) xs = xs.filter((c) => c.type === t.value);
    const rank: Record<Health, number> = { degraded: 0, warning: 1, unknown: 2, healthy: 3 };
    xs.sort((a, b) => rank[a.health] - rank[b.health]);
    items = xs.map((c) => ({ id: c.id, label: c.displayName }));
    if (h && h.value !== "unhealthy") params.set("health", h.value);
    exact = !t && (!h || h.value !== "unhealthy") && !sev;
  } else if (kind === "finding") {
    base = "rhel/advisor/recommendations";
    let xs = data.findings.filter((f) => f.workspace === ws);
    if (sev) xs = xs.filter((f) => f.severity === sev);
    const cat = get("category")[0];
    if (cat) xs = xs.filter((f) => f.category === cat.value);
    if (get("fixable").length) xs = xs.filter((f) => f.playbook);
    if (get("reboot").length) xs = xs.filter((f) => f.rebootRequired);
    if (get("newly").length) xs = xs.filter((f) => f.newlyAffectedSystemIds.length > 0);
    xs.sort((a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity] || b.affectedSystemIds.length - a.affectedSystemIds.length);
    items = xs.map((f) => ({ id: f.id, label: f.title, severity: f.severity }));
    if (sev) params.set("severity", sev);

    exact = !cat && !get("fixable").length && !get("reboot").length && !get("newly").length && (!sev || sev === "critical");
  } else if (kind === "cve") {
    base = "rhel/vulnerability/cves";
    let xs = data.cves.filter((c) => (c.rhelSystems[ws]?.length ?? 0) > 0);
    if (sev) xs = xs.filter((c) => c.severity === sev);
    const cv = get("cvss")[0];
    if (cv) xs = xs.filter((c) => c.cvss >= cv.min);
    xs.sort((a, b) => b.cvss - a.cvss);
    items = xs.map((c) => ({ id: c.id, label: `${c.id} · ${c.title}`, severity: c.severity }));
    if (sev) params.set("severity", sev);
    if (cv) params.set("cvss", String(cv.min));
    exact = true;
  } else if (kind === "job") {
    base = "ansible/analytics/job-explorer";
    let xs = data.jobs.filter((j) => j.workspace === ws);
    const st = get("status")[0];
    if (st) xs = xs.filter((j) => j.status === st.value);
    xs.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
    items = xs.map((j) => ({ id: j.id, label: `Job #${j.number} · ${j.template}` }));
    if (st) params.set("status", st.value);
  }

  const qs = params.toString();
  return { kind, ws, wsName, items, total: items.length, phrase: describe(kind, p.filters, wsName, items.length), href: `/${ws}/${base}${qs ? `?${qs}` : ""}`, exact };
}

function describe(kind: Kind, filters: Filter[], wsName: string, n: number) {
  const pre: string[] = [];
  const post: string[] = [];
  for (const f of filters) {
    switch (f.key) {
      case "severity": if (kind === "system" && f.value !== "critical") post.push(`with ${SEV_LABEL[f.value].toLowerCase()} or worse issues`); else pre.push(SEV_LABEL[f.value].toLowerCase()); break;
      case "status": pre.push(f.value); break;
      case "health": pre.push(f.value === "unhealthy" ? "unhealthy" : f.value); break;
      case "type": pre.push(f.value); break;
      case "os": pre.push(f.value); break;
      case "category": pre.push(f.value.toLowerCase()); break;
      case "tag": post.push(`tagged ${f.value}`); break;
      case "stale": post.push(f.days === STALE_DAYS ? `with ${NO_CHECKIN_PHRASE}` : `not seen in ${f.days} ${f.days === 1 ? "day" : "days"}`); break;
      case "fixable": post.push("with a playbook"); break;
      case "reboot": post.push("that need a reboot"); break;
      case "newly": post.push("with newly affected systems"); break;
      case "cvss": post.push(`with CVSS ${f.min} or higher`); break;
      case "workspace": break;
    }
  }
  const noun = KIND_NOUN[kind][n === 1 ? 0 : 1];
  return [...pre, noun, `in ${wsName}`, ...post].join(" ");
}

function localStore<T>(key: string, initial: T) {
  let value = initial;
  let loaded = false;
  const ls = new Set<() => void>();
  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try { const raw = window.localStorage.getItem(key); if (raw) value = JSON.parse(raw) as T; } catch {}
  };
  return {
    get: () => { load(); return value; },
    getServer: () => initial,
    set(fn: (v: T) => T) {
      load();
      value = fn(value);
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch {}
      ls.forEach((l) => l());
    },
    subscribe(l: () => void) { ls.add(l); return () => { ls.delete(l); }; },
  };
}

const usage = localStore<Record<string, { n: number; t: number }>>("hcc.cc.usage.v1", {});
export function recordUse(id: string) {
  usage.set((u) => ({ ...u, [id]: { n: (u[id]?.n ?? 0) + 1, t: Date.now() } }));
}

export function usageBoost(id: string) {
  const u = usage.get()[id];
  if (!u) return 0;
  const days = (Date.now() - u.t) / DAY;
  return Math.min(24, 9 * Math.log2(1 + u.n)) * Math.pow(0.5, days / 14);
}
export function useUsage() {
  return useSyncExternalStore(usage.subscribe, usage.get, usage.getServer);
}

const history = localStore<string[]>("hcc.cc.history.v1", []);
export function rememberQuery(q: string) {
  const t = q.trim();
  if (t.length < 2) return;
  history.set((h) => [t, ...h.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 12));
}
export function forgetQuery(q: string) { history.set((h) => h.filter((x) => x !== q)); }
export function useHistory() {
  return useSyncExternalStore(history.subscribe, history.get, history.getServer);
}

const tagStore = localStore<Record<string, string[]>>("hcc.cc.tags.v1", {});
export const ccTags = {
  add(ids: string[], tag: string) {
    const added: string[] = [];
    tagStore.set((m) => {
      const next = { ...m };
      for (const id of ids) {
        const cur = next[id] ?? [];
        if (!cur.includes(tag)) { next[id] = [...cur, tag]; added.push(id); }
      }
      return next;
    });
    return added;
  },
  remove(ids: string[], tag: string) {
    tagStore.set((m) => {
      const next = { ...m };
      for (const id of ids) next[id] = (next[id] ?? []).filter((t) => t !== tag);
      return next;
    });
  },
};
export function useCcTags() {
  return useSyncExternalStore(tagStore.subscribe, tagStore.get, tagStore.getServer);
}

export function relTime(iso: string, now: number) {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.floor(h / 24)} days ago`;
}

export const plural = (n: number, one: string, many = one + "s") => `${n.toLocaleString()} ${n === 1 ? one : many}`;
