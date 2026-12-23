"use client";

import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Button, Card, CardBody, DescriptionList, DescriptionListDescription, DescriptionListGroup, DescriptionListTerm, Divider, Label, LabelGroup,
  Menu, MenuContent, MenuGroup, MenuItem, MenuList, Modal, ModalBody, Progress, ProgressMeasureLocation, ProgressSize, ProgressVariant,
  TextInputGroup, TextInputGroupMain, ToggleGroup, ToggleGroupItem,
} from "@patternfly/react-core";
import {
  ArrowRight, AtSign, BookOpen, Check, ChevronRight, Copy, Eye, Filter, Hashtag, History, Info, LayoutGrid,
  MagicWand, Plus, RotateCcw, Search, Sparkles, Pin, PinSolid, WarningCircleSolid, WarningTriangleSolid, X, CheckCircleSolid,
  CircleHelp, Server, Box, Shield, Zap, Activity,
} from "@shared/icons";
import { ModerateIcon } from "@shared/severity-moderate";
import { NO_DATA, usagePct } from "@shared/severity";
import { keyParts } from "@shared/Keys";
import { NO_CHECKIN_LABEL } from "@shared/metrics";
import {
  ccTags, filterLabel, haystackScore, isQuestion, KIND_NOUN, makeFacts, matchRanges, matchScore, parseQuery, plural, recordUse, relTime,
  rememberQuery, removeFilterText, runFilters, SEV_LABEL, SEV_ORDER, SEV_RANK, usageBoost, useCcTags, useHistory, useUsage,
  type CCData, type Filter as CCFilter, type FilteredList, type Kind, type Severity,
} from "./engine";

function KeyChip({ keys }: { keys: string | readonly string[] }) {
  const { parts, label } = keyParts(keys);
  return (
    <kbd className="hcc-keys" aria-label={`Shortcut: ${label}`}>
      {parts.map((p, i) => ("key" in p ? <span key={i}>{p.key}</span> : <span key={i} className="hcc-keys-word">{p.join}</span>))}
    </kbd>
  );
}

export type { CCData } from "./engine";

export interface CCIndexItem {
  id: string;
  group: "Services" | "Pages" | "Resources" | "Workspaces";
  label: string;
  context: string;
  kind: string;
  href: string;
  icon: ReactNode;
  serviceId?: string;
  keywords: string[];
  mono?: boolean;
  workspace?: string;
}
export interface CCAction { id: string; label: string; icon: ReactNode; keys?: string; about?: string; keywords?: string[]; run: () => void }
export interface CCAttention { id: string; title: string; severity: Severity; resource: string; href: string; why: string; logo: ReactNode; acknowledged: boolean;

  detail?: string }
export interface CCLink { href: string; title: string; kind: string; icon: ReactNode; path?: string }
export interface CCService { id: string; name: string; shortName: string; category: string; description: string; href: string; logo: ReactNode }

export interface CCHost {
  ws: string;
  workspaces: { id: string; name: string; description?: string }[];
  page: { title: string; href: string; serviceId?: string | null; kind: string };
  data: CCData;
  now: number;
  index: CCIndexItem[];
  services: CCService[];
  categories: string[];

  actions: CCAction[];
  attention: CCAttention[];
  recents: CCLink[];
  starred: CCLink[];
  navigate: (href: string) => void;
  peek: (entity: string) => void;

  ask: (text: string | null) => void;
  toast: (t: { title: string; body?: string; tone?: "default" | "success" | "danger"; action?: { label: string; run: () => void } }) => void;
  pins: { has: (href: string) => boolean; toggle: (p: { href: string; title: string; kind: string; service: string | null }) => boolean };
  tasks: { start: (t: { ws: string; title: string; findingId: string; hosts: string[]; systemIds?: string[]; durationMs: number }) => { id: string }; cancel: (id: string) => void };
  openPlanner: (findingId: string, systemIds?: string[]) => void;

  inbox: { acknowledge: (id: string) => void; done?: (id: string) => void; reopen: (id: string) => void };
  entityOf: (href: string) => string | null;
  hrefOf: (kind: Kind, id: string, ws?: string) => string;
  logo: (serviceId: string) => ReactNode;
}

export type CCMode = "" | "/" | "@" | ">" | "?";

type Trail = { t: "text"; text: string } | { t: "keys"; keys: string } | { t: "sev"; sev: Severity };
interface Row {
  id: string;
  group: string;
  label: string;

  meta?: string;
  icon: ReactNode;
  trail?: Trail;
  entity?: string | null;
  href?: string;
  mono?: boolean;
  ai?: boolean;

  q?: string;
  about?: string;
  attentionId?: string;
  special?: "answer" | "filter";
  list?: FilteredList;
  run: () => void;
}
const selectable = (r: Row) => !!r.entity && !r.special;

interface Plan {
  id: string;
  title: string;
  verb: string;
  icon: ReactNode;
  changes: ReactNode[];
  note?: string;
  secondary?: { label: string; run: () => void };
  apply: () => { toast: string; body?: string; undo?: () => void };
}
interface ActionItem { id: string; label: string; icon: ReactNode; keys?: string; ai?: boolean; plan?: () => Plan; tag?: boolean; run?: () => void }

type View =
  | { t: "list" }
  | { t: "actions"; targets: Row[] }
  | { t: "tag"; targets: Row[] }
  | { t: "confirm"; plan: Plan; back: View };

const SCOPES: { mode: CCMode; label: string }[] = [
  { mode: "", label: "All" },
  { mode: "/", label: "Services" },
  { mode: "@", label: "Records" },
  { mode: ">", label: "Actions" },
];
const PLACEHOLDER: Record<CCMode, string> = {
  "": "Search or ask",
  "/": "Find a service",
  "@": "Find a system, cluster, CVE or recommendation",
  ">": "Run a command",
  "?": "Ask Red Hat about this workspace",
};
const SUGGESTIONS = ["How many systems aren't checking in?", "Systems not seen in 7 days", "Which clusters are degraded?", "Failed jobs"];

const KIND_ICON: Record<Kind, ReactNode> = { system: <Server />, cluster: <Box />, finding: <Activity />, cve: <Shield />, job: <Zap /> };

function SevIcon({ sev }: { sev: Severity }) {
  const I = sev === "critical" ? WarningCircleSolid : sev === "important" ? WarningTriangleSolid : sev === "moderate" ? ModerateIcon : Info;
  return <I className="hcc-cc-sev" data-sev={sev} aria-hidden />;
}

function Keys({ keys }: { keys: string }) {
  return <KeyChip keys={keys} />;
}

function Highlight({ text, q }: { text: string; q?: string }) {
  const ranges = q ? matchRanges(text, q) : [];
  if (!ranges.length) return <>{text}</>;
  const out: ReactNode[] = [];
  let at = 0;
  ranges.forEach(([a, b], i) => {
    if (a < at) return;
    out.push(text.slice(at, a), <mark key={i} className="hcc-cc-mark">{text.slice(a, b)}</mark>);
    at = b;
  });
  out.push(text.slice(at));
  return <>{out}</>;
}

export function CommandCenter({ open, onOpenChange, initial = "", host }: { open: boolean; onOpenChange: (o: boolean) => void; initial?: string; host: CCHost }) {
  const { ws, data, now } = host;
  const wsName = host.workspaces.find((w) => w.id === ws)?.name ?? "this workspace";
  const [raw, setRaw] = useState("");
  const [active, setActive] = useState(0);
  const [view, setView] = useState<View>({ t: "list" });
  const [picked, setPicked] = useState<Map<string, Row>>(new Map());

  const before = useRef("");
  const [histAt, setHistAt] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const extraTags = useCcTags();
  const historyList = useHistory();
  useUsage();

  useEffect(() => {
    if (!open) return;
    setRaw(initial); setActive(0); setView({ t: "list" }); setPicked(new Map()); setHistAt(-1);

    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, [open, initial]);

  const mode = (raw[0] && "/@>?".includes(raw[0]) ? raw[0] : "") as CCMode;
  const text = mode ? raw.slice(1) : raw;
  const q = text.trim();
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);

  const facts = useMemo(() => makeFacts(data, now, extraTags), [data, now, extraTags]);
  const knownTags = useMemo(() => {
    const t = new Set<string>();
    for (const x of data.systems) if (x.workspace === ws) x.tags.forEach((g) => t.add(g));
    Object.values(extraTags).forEach((xs) => xs.forEach((g) => t.add(g)));
    return [...t].sort();
  }, [data.systems, ws, extraTags]);

  const parsed = useMemo(() => (q && (mode === "" || mode === "@" || mode === "?") ? parseQuery(q, { ws, workspaces: host.workspaces, tags: knownTags }) : null), [q, mode, ws, host.workspaces, knownTags]);

  const filtered = useMemo(() => {
    if (!parsed?.kind) return null;
    const meaningful = parsed.filters.some((f) => f.key !== "workspace") || parsed.named;
    if (!meaningful || (parsed.rest && !parsed.named) || parsed.rest.split(" ").filter(Boolean).length > 1) return null;
    return runFilters(parsed, data, facts, { ws, workspaces: host.workspaces });
  }, [parsed, data, facts, ws, host.workspaces]);
  const question = !!q && (mode === "?" || isQuestion(q));
  const showAnswer = !!filtered && question;

  const recordRow = useCallback((kind: Kind, id: string, group: string, rws = ws): Row | null => {
    const href = host.hrefOf(kind, id, rws);
    const base = { group, entity: `${kind}:${id}`, href, icon: KIND_ICON[kind], run: () => { recordUse(`rec:${kind}:${id}`); close(); host.navigate(href); } };
    if (kind === "system") {
      const x = data.systems.find((y) => y.id === id);
      if (!x) return null;
      const worst = facts.worstFor(x.id);
      const stale = facts.isStale(x);
      return { ...base, id: `sys:${id}`, label: x.hostname, mono: true, meta: `${x.os} · ${x.role} · ${stale ? "last seen " : "seen "}${relTime(x.lastSeen, now)}`, trail: worst ? { t: "sev", sev: worst } : { t: "text", text: "RHEL system" } };
    }
    if (kind === "cluster") {
      const c = data.clusters.find((y) => y.id === id);
      if (!c) return null;
      return { ...base, id: `cl:${id}`, label: c.displayName, mono: true, meta: `${c.type} ${c.version} · ${c.region} · ${c.health === "healthy" ? "Healthy" : c.healthReason ?? c.health}`, trail: { t: "text", text: c.health === "healthy" ? "Cluster" : c.health[0].toUpperCase() + c.health.slice(1) } };
    }
    if (kind === "finding") {
      const f = data.findings.find((y) => y.id === id);
      if (!f) return null;
      const n = f.affectedSystemIds.length;
      return { ...base, id: `rec:${id}`, label: f.title, meta: `Advisor · ${f.category} · ${plural(n, "system")}${f.newlyAffectedSystemIds.length ? `, ${f.newlyAffectedSystemIds.length} new` : ""}${f.playbook ? " · playbook" : ""}`, trail: { t: "sev", sev: f.severity } };
    }
    if (kind === "cve") {
      const c = data.cves.find((y) => y.id === id);
      if (!c) return null;
      return { ...base, id: `cve:${id}`, label: c.id, mono: true, meta: `${c.title} · CVSS ${c.cvss} · ${plural(c.rhelSystems[rws]?.length ?? 0, "system")}`, trail: { t: "sev", sev: c.severity } };
    }
    const j = data.jobs.find((y) => y.id === id);
    if (!j) return null;
    return { ...base, id: `job:${id}`, label: `Job #${j.number} · ${j.template}`, meta: `${j.status[0].toUpperCase() + j.status.slice(1)} · ${j.inventory} · ${relTime(j.startedAt, now)}${j.failedHost ? ` · failed on ${j.failedHost}` : ""}`, trail: { t: "text", text: j.status === "failed" ? "Failed" : "Job run" } };
  }, [data, facts, host, ws, now, close]);

  const rows = useMemo<Row[]>(() => {
    const go = (href: string, useId?: string) => () => { if (useId) recordUse(useId); if (q) rememberQuery(raw); close(); host.navigate(href); };
    const askRow = (group: string, label = `Ask Red Hat: “${q}”`): Row => ({ id: "ask:q", group, label, meta: `Answers with ${host.page.title} and ${wsName} as context`, icon: <Sparkles />, ai: true, trail: { t: "keys", keys: "Ctrl J" }, run: () => { rememberQuery(raw); close(); host.ask(q); } });
    const fromIndex = (it: CCIndexItem, group: string): Row => {
      const entity = it.workspace ? null : host.entityOf(it.href);
      const [path, ...detail] = it.context.split(" · ");
      return {
        id: it.id, group, label: it.label, mono: it.mono, q,
        meta: it.group === "Pages" ? it.context : it.group === "Resources" ? [path, ...detail].join(" · ") : it.context,
        icon: it.group === "Resources" ? it.icon : it.serviceId ? host.logo(it.serviceId) : it.icon,
        trail: { t: "text", text: it.kind }, entity, href: it.workspace ? undefined : it.href, run: go(it.href, it.id),
      };
    };
    const actRow = (a: CCAction, group = "Actions"): Row => ({ id: `act:${a.id}`, group, label: a.label, q, meta: a.about, icon: a.icon, trail: a.keys ? { t: "keys", keys: a.keys } : undefined, run: () => { recordUse(`act:${a.id}`); if (q) rememberQuery(raw); close(); a.run(); } });
    const starredHere = host.pins.has(host.page.href);
    const pageActs: CCAction[] = [
      { id: "page-ask", label: `Ask Red Hat about ${host.page.title}`, icon: <Sparkles />, keys: "Ctrl J", about: "Opens Ask with this page attached", keywords: ["assistant", "help", "chat"], run: () => host.ask(null) },
      { id: "page-star", label: starredHere ? "Unpin this page" : "Pin this page", icon: starredHere ? <PinSolid /> : <Pin />, about: "Pinned pages are watched in the navigation: counts, health and what is new", keywords: ["pin", "star", "favorite", "bookmark", "watch"], run: () => { const on = host.pins.toggle({ href: host.page.href, title: host.page.title, kind: host.page.kind, service: host.page.serviceId ?? null }); host.toast({ title: on ? "Pinned" : "Unpinned", body: host.page.title, action: { label: "Undo", run: () => host.pins.toggle({ href: host.page.href, title: host.page.title, kind: host.page.kind, service: host.page.serviceId ?? null }) } }); } },
      { id: "page-copy", label: "Copy link to this page", icon: <Copy />, about: "Filters and the open peek are part of the link", keywords: ["share", "url"], run: () => { navigator.clipboard?.writeText(window.location.href).then(() => host.toast({ title: "Link copied", body: host.page.title }), () => host.toast({ tone: "danger", title: "Could not copy", body: "The browser blocked clipboard access." })); } },
    ];
    const allActs = [...pageActs, ...host.actions];

    if (mode === "?") return q ? [{ ...askRow("Ask Red Hat", q), id: "ask:q" }] : SUGGESTIONS.map((t, i) => ({ id: `sug:${i}`, group: "Try asking", label: t, icon: <Sparkles />, ai: true, run: () => setRaw(t) }));

    if (mode === "/") {
      return host.categories.flatMap((cat) => host.services
        .filter((x) => x.category === cat)
        .map((x) => ({ x, sc: q ? Math.max(matchScore(x.name, q), matchScore(x.shortName, q), haystackScore([x.name, x.category, x.description], q)) : 1 }))
        .filter((y) => y.sc > 0)
        .map(({ x }): Row => ({ id: `svc:${x.id}`, group: cat, label: x.name, q, meta: x.description, icon: x.logo, trail: { t: "text", text: "Service" }, href: x.href, run: go(x.href, `svc:${x.id}`) })));
    }

    if (!q) {
      if (mode === ">") return allActs.map((a) => actRow(a));
      if (mode === "@") {
        const sys = data.systems.filter((x) => x.workspace === ws).sort((a, b) => (SEV_RANK[facts.worstFor(a.id) ?? "low"] + (facts.worstFor(a.id) ? 0 : 1)) - (SEV_RANK[facts.worstFor(b.id) ?? "low"] + (facts.worstFor(b.id) ? 0 : 1)));
        const recent = host.recents.map((r) => host.entityOf(r.href)).filter(Boolean) as string[];
        const recentRows = recent.slice(0, 4).map((e) => recordRow(e.split(":")[0] as Kind, e.slice(e.indexOf(":") + 1), "Recently viewed")).filter(Boolean) as Row[];
        const crit = sys.slice(0, 6).map((x) => recordRow("system", x.id, "Most at risk")).filter(Boolean) as Row[];
        return [...recentRows, ...crit.filter((r) => !recentRows.some((x) => x.id === r.id))];
      }
      const attention = host.attention.filter((a) => !a.acknowledged).slice(0, 3).map<Row>((a) => ({
        id: `att:${a.id}`, group: "Inbox", label: a.title, meta: a.detail ?? a.resource, icon: a.logo, trail: { t: "sev", sev: a.severity },
        entity: host.entityOf(a.href), href: a.href, about: a.why, attentionId: a.id, run: go(a.href, `att:${a.id}`),
      }));
      const hist = historyList.slice(0, 3).map<Row>((h, i) => ({ id: `hist:${i}`, group: "Recent searches", label: h, icon: <History />, trail: i === 0 ? { t: "keys", keys: "↑" } : undefined, run: () => { setRaw(h); setActive(0); } }));
      const recent = host.recents.slice(0, 4).map<Row>((r) => ({ id: `recent:${r.href}`, group: "Recent", label: r.title, meta: r.path, icon: r.icon, trail: { t: "text", text: r.kind }, entity: host.entityOf(r.href), href: r.href, mono: /^[a-z0-9.-]+$/.test(r.title) && r.title.includes("-"), run: go(r.href, `recent:${r.href}`) }));
      const starred = host.starred.slice(0, 4).map<Row>((p) => ({ id: `pin:${p.href}`, group: "Pinned", label: p.title, meta: p.path, icon: p.icon, trail: { t: "text", text: p.kind }, entity: host.entityOf(p.href), href: p.href, run: go(p.href, `pin:${p.href}`) }));
      const tryAsk = historyList.length ? [] : SUGGESTIONS.slice(0, 2).map<Row>((t, i) => ({ id: `sug:${i}`, group: "Try", label: t, meta: i === 0 ? "Answers appear right here" : "Words become filters", icon: i === 0 ? <Sparkles /> : <Filter />, ai: i === 0, run: () => { setRaw(t); setActive(0); } }));
      return [...attention, ...hist, ...pageActs.map((a) => actRow(a, "This page")), ...recent, ...starred, ...tryAsk];
    }

    const svc = host.page.serviceId;
    const scoreIt = (id: string, label: string, fields: string[], serviceId?: string) => {
      const base = Math.max(matchScore(label, q), ...fields.map((f) => matchScore(f, q) * 0.55), haystackScore([label, ...fields], q));
      if (base <= 0) return 0;
      return base + usageBoost(id) + (svc && serviceId === svc ? 6 : 0);
    };
    const items = host.index.map((it) => ({ it, sc: scoreIt(it.id, it.label, [it.context, it.kind, ...it.keywords], it.serviceId) })).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc);
    const acts = allActs.map((a) => ({ a, sc: scoreIt(`act:${a.id}`, a.label, a.keywords ?? []) })).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc);

    if (mode === ">") return acts.map(({ a }) => actRow(a));
    if (mode === "@" && !filtered) return items.filter((x) => x.it.group === "Resources").slice(0, 24).map((x) => fromIndex(x.it, "Records"));

    const out: Row[] = [];

    if (filtered) {
      const noun = KIND_NOUN[filtered.kind][1];
      if (showAnswer) {
        out.push({ id: "answer", group: "Answer", label: filtered.phrase, special: "answer", list: filtered, icon: <Sparkles />, ai: true, href: filtered.href, run: go(filtered.href, `list:${filtered.href}`) });
      } else {
        out.push({ id: "filter", group: "Filtered list", label: filtered.total ? `Open ${plural(filtered.total, KIND_NOUN[filtered.kind][0], noun)}` : `No ${filtered.phrase}`, meta: filtered.phrase[0].toUpperCase() + filtered.phrase.slice(1), special: "filter", list: filtered, icon: <Filter />, href: filtered.href, trail: { t: "keys", keys: "↵" }, run: go(filtered.href, `list:${filtered.href}`) });
      }

      if (filtered.total === 0 && parsed) {
        for (const f of parsed.filters) {
          if (f.key === "workspace") continue;
          const loose = runFilters({ ...parsed, filters: parsed.filters.filter((x) => x !== f) }, data, facts, { ws, workspaces: host.workspaces });
          if (loose?.total) out.push({ id: `loosen:${f.key}:${f.match}`, group: "Nearest matches", label: `Without “${filterLabel(f)}”: ${plural(loose.total, KIND_NOUN[loose.kind][0], KIND_NOUN[loose.kind][1])}`, meta: loose.phrase[0].toUpperCase() + loose.phrase.slice(1), icon: <Filter />, trail: { t: "text", text: "Remove filter" }, run: () => { setRaw(mode + removeFilterText(text, f)); setActive(0); } });
        }
      }
      const matches = filtered.items.slice(0, 8).map((x) => recordRow(filtered.kind, x.id, filtered.total > 8 ? `First 8 of ${filtered.total}` : `Matching ${noun}`, filtered.ws)).filter(Boolean) as Row[];
      out.push(...matches);
      if (question && !showAnswer) out.unshift(askRow("Ask Red Hat"));
      if (showAnswer) out.push(askRow("Ask Red Hat", `Ask Red Hat for more about this`));
      return out;
    }

    const pick = (g: CCIndexItem["group"], n: number, label: string) => {
      const seen = new Map<string, { row: Row; more: number }>();
      for (const x of items) {
        if (x.it.group !== g) continue;
        const key = x.it.kind === "Job run" ? `job:${x.it.label.split(" · ").slice(1).join(" · ")}` : x.it.id;
        const hit = seen.get(key);
        if (hit) { hit.more++; continue; }
        if (seen.size >= n) continue;
        seen.set(key, { row: fromIndex(x.it, label), more: 0 });
      }
      return [...seen.values()].map(({ row, more }) => (more ? { ...row, meta: `${row.meta} · and ${plural(more, "earlier run")}` } : row));
    };
    const groups = [
      ...acts.slice(0, 4).map(({ a }) => actRow(a)),
      ...pick("Resources", 8, "Records"),
      ...pick("Pages", 6, "Pages"),
      ...pick("Services", 4, "Services"),
      ...pick("Workspaces", 3, "Workspaces"),
    ];

    const bestItem = items[0];
    const bestAct = acts[0];
    const top = bestItem && (!bestAct || bestItem.sc >= bestAct.sc) ? { id: bestItem.it.id, sc: bestItem.sc } : bestAct ? { id: `act:${bestAct.a.id}`, sc: bestAct.sc } : null;
    if (top && top.sc >= 70 && groups.length > 2) {
      const i = groups.findIndex((r) => r.id === top.id);
      if (i >= 0) { const [r] = groups.splice(i, 1); out.push({ ...r, group: "Top result" }); }
    }
    out.push(...groups);

    if (!out.length) return [];
    return question ? [askRow("Ask Red Hat"), ...out] : [...out, askRow("Ask Red Hat")];
  }, [mode, q, raw, text, parsed, host, data, facts, ws, wsName, filtered, showAnswer, question, historyList, recordRow, close]);

  const deadEnds = useMemo<Row[]>(() => {
    if (rows.length || !q || mode === "?" || mode === ">") return [];
    const group = `Nothing in ${wsName} matches “${q}”`;
    const out: Row[] = [
      { id: "none:ask", group, label: `Ask Red Hat: “${q}”`, meta: "Ask can search across services and explain what it finds", icon: <Sparkles />, ai: true, trail: { t: "keys", keys: "Ctrl J" }, run: () => { rememberQuery(raw); close(); host.ask(q); } },
    ];

    for (const w of host.workspaces) {
      if (w.id === ws) continue;
      const hit = data.systems.find((x) => x.workspace === w.id && matchScore(x.hostname, q) >= 56) ?? null;
      const cl = hit ? null : data.clusters.find((x) => x.workspace === w.id && matchScore(x.displayName, q) >= 56) ?? null;
      if (hit) { const r = recordRow("system", hit.id, group, w.id); if (r) out.push({ ...r, id: `none:ws:${w.id}`, meta: `Found in ${w.name} · ${r.meta}`, trail: { t: "text", text: w.name } }); }
      else if (cl) { const r = recordRow("cluster", cl.id, group, w.id); if (r) out.push({ ...r, id: `none:ws:${w.id}`, meta: `Found in ${w.name} · ${r.meta}`, trail: { t: "text", text: w.name } }); }
    }
    out.push({ id: "none:docs", group, label: `Search the documentation for “${q}”`, meta: "Opens Red Hat documentation in a new tab", icon: <BookOpen />, trail: { t: "text", text: "docs.redhat.com" }, run: () => { window.open(`https://docs.redhat.com/en/search?q=${encodeURIComponent(q)}`, "_blank", "noopener"); close(); } });
    const cve = /^cve-\d{4}-\d{3,}$/i.test(q);
    const hosty = /^[a-z0-9][a-z0-9.-]*[-.][a-z0-9.-]+$/i.test(q);
    if (cve) out.push({ id: "none:cve", group, label: `Look up ${q.toUpperCase()} in the Red Hat CVE database`, meta: "Not seen in this workspace yet", icon: <Shield />, trail: { t: "text", text: "access.redhat.com" }, run: () => { window.open(`https://access.redhat.com/security/cve/${q.toUpperCase()}`, "_blank", "noopener"); close(); } });
    else out.push({ id: "none:create", group, label: hosty ? `Register “${q}” as a new system` : "Register a system or cluster", meta: "Opens the set-up guide for this workspace", icon: <Plus />, run: () => { close(); host.navigate(`/${ws}/get-started`); } });
    return out;
  }, [rows.length, q, mode, raw, wsName, host, ws, data, recordRow, close]);

  const actionsFor = useCallback((targets: Row[]): ActionItem[] => {
    const many = targets.length > 1;
    const one = targets[0];
    const ents = targets.map((t) => t.entity).filter(Boolean) as string[];
    const kindOf = (e: string) => e.slice(0, e.indexOf(":")) as Kind;
    const idOf = (e: string) => e.slice(e.indexOf(":") + 1);
    const systemIds = ents.filter((e) => kindOf(e) === "system").map(idOf);
    const findingIds = ents.filter((e) => kindOf(e) === "finding").map(idOf);
    const hrefs = targets.filter((t) => t.href);
    const list: ActionItem[] = [];
    const nameList = (xs: string[]) => (xs.length <= 3 ? xs.join(", ") : `${xs.slice(0, 3).join(", ")} and ${xs.length - 3} more`);
    const sysName = (id: string) => (data.systems.find((x) => x.id === id)?.hostname ?? id).replace(/-/g, "\u2011");

    if (!many && one.href) list.push({ id: "open", label: "Open", icon: <ArrowRight />, keys: "↵", run: one.run });

    const fixPlans: { findingId: string; hosts: string[] }[] = [];
    for (const fid of findingIds) {
      const f = data.findings.find((x) => x.id === fid);
      if (f?.playbook) fixPlans.push({ findingId: f.id, hosts: f.affectedSystemIds });
    }
    if (systemIds.length) {
      const cands = data.findings.filter((f) => f.playbook && f.workspace === ws && f.affectedSystemIds.some((id) => systemIds.includes(id)));
      cands.sort((a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity] || b.affectedSystemIds.filter((id) => systemIds.includes(id)).length - a.affectedSystemIds.filter((id) => systemIds.includes(id)).length);
      if (cands[0]) fixPlans.push({ findingId: cands[0].id, hosts: cands[0].affectedSystemIds.filter((id) => systemIds.includes(id)) });
    }
    if (fixPlans.length) {
      const totalHosts = new Set(fixPlans.flatMap((p) => p.hosts)).size;
      list.push({
        id: "fix", label: many || fixPlans[0].hosts.length > 1 ? `Plan fix for ${plural(totalHosts, "system")}` : "Plan fix", icon: <MagicWand />,
        plan: () => {
          const first = data.findings.find((x) => x.id === fixPlans[0].findingId)!;
          const minutes = Math.max(2, Math.round(1 + totalHosts * 0.5));
          const skipped = systemIds.filter((id) => !fixPlans.some((p) => p.hosts.includes(id)));
          return {
            id: "fix",
            title: fixPlans.length > 1 ? `Run ${fixPlans.length} fixes on ${plural(totalHosts, "system")}` : `Fix “${first.title}”`,
            verb: totalHosts > 1 ? `Run fix on ${totalHosts} systems` : "Run fix",
            icon: <MagicWand />,
            changes: [
              ...fixPlans.map((p) => {
                const f = data.findings.find((x) => x.id === p.findingId)!;
                return <Fragment key={p.findingId}>Runs the Ansible playbook for <strong>{f.title}</strong> on {nameList(p.hosts.map(sysName))}</Fragment>;
              }),
              fixPlans.some((p) => data.findings.find((x) => x.id === p.findingId)?.rebootRequired) ? "Restarts each system once the fix is applied" : "No restart needed",
              `Takes about ${minutes} min. You can follow it in Tasks and cancel it any time`,
              ...(skipped.length ? [`${nameList(skipped.map(sysName))} ${skipped.length === 1 ? "isn't" : "aren't"} affected and ${skipped.length === 1 ? "is" : "are"} left alone`] : []),
            ],
            secondary: { label: "Review in planner", run: () => { close(); host.openPlanner(fixPlans[0].findingId, systemIds.length ? fixPlans[0].hosts : undefined); } },
            apply: () => {
              const started = fixPlans.map((p) => {
                const f = data.findings.find((x) => x.id === p.findingId)!;
                return host.tasks.start({ ws, title: `Fix: ${f.title}`, findingId: f.id, hosts: p.hosts.map((id) => data.systems.find((x) => x.id === id)?.hostname ?? id), systemIds: p.hosts, durationMs: 45_000 + p.hosts.length * 6_000 });
              });
              return { toast: fixPlans.length > 1 ? `${fixPlans.length} fixes started` : "Fix started", body: `${plural(totalHosts, "system")} · follow it in Tasks`, undo: () => started.forEach((t) => host.tasks.cancel(t.id)) };
            },
          };
        },
      });
    }

    if (systemIds.length) list.push({ id: "tag", label: systemIds.length > 1 ? `Tag ${systemIds.length} systems…` : "Add a tag…", icon: <Hashtag />, tag: true });

    const ackIds = [...new Set(targets.flatMap((t) => (t.attentionId ? [t.attentionId] : host.attention.filter((a) => !a.acknowledged && t.entity && host.entityOf(a.href) === t.entity).map((a) => a.id))))];
    const ackOpen = ackIds.filter((id) => !host.attention.find((a) => a.id === id)?.acknowledged);
    if (ackOpen.length) {
      list.push({
        id: "ack", label: ackOpen.length > 1 ? `Mark ${ackOpen.length} items done` : "Mark done", icon: <Check />,
        plan: () => ({
          id: "ack", title: ackOpen.length > 1 ? `Mark ${ackOpen.length} items done` : `Mark “${host.attention.find((a) => a.id === ackOpen[0])?.title}” done`, verb: "Mark done", icon: <Check />,
          changes: [
            `Moves ${ackOpen.length > 1 ? `${ackOpen.length} items` : `“${host.attention.find((a) => a.id === ackOpen[0])?.title}”`} to Done in your Inbox`,
            ackOpen.length > 1 ? "The underlying issues stay on their records until they are fixed" : "The underlying issue stays on its record until it is fixed",
            "You can reopen it from the Done tab",
          ],
          apply: () => { const done = host.inbox.done ?? host.inbox.acknowledge; ackOpen.forEach((id) => done(id)); return { toast: ackOpen.length > 1 ? `${ackOpen.length} items marked done` : "Marked done", undo: () => ackOpen.forEach((id) => host.inbox.reopen(id)) }; },
        }),
      });
    }

    if (hrefs.length) {
      const unstarred = hrefs.filter((t) => !host.pins.has(t.href!));
      const allStarred = unstarred.length === 0;
      const set = allStarred ? hrefs : unstarred;
      list.push({
        id: "star", label: allStarred ? (many ? `Unpin ${set.length} items` : "Unpin") : many ? `Pin ${set.length} items` : "Pin", icon: allStarred ? <PinSolid /> : <Pin />,
        plan: () => ({
          id: "star", title: allStarred ? "Remove from Pinned" : "Add to Pinned", verb: allStarred ? "Unpin" : "Pin", icon: <Pin />,
          changes: [
            `${allStarred ? "Removes" : "Adds"} ${nameList(set.map((t) => t.label))} ${allStarred ? "from" : "to"} Pinned, where they are watched`,
            "Pins belong to this workspace and keep their filters",
          ],
          apply: () => {
            const toggle = () => set.forEach((t) => host.pins.toggle({ href: t.href!, title: t.label, kind: t.trail?.t === "text" ? t.trail.text : "Record", service: null }));
            toggle();
            return { toast: allStarred ? "Unpinned" : set.length > 1 ? `${set.length} items pinned` : "Pinned", body: set.length === 1 ? set[0].label : undefined, undo: toggle };
          },
        }),
      });
    }

    if (!many && one.entity) list.push({ id: "peek", label: "Peek", icon: <Eye />, keys: "Alt ↵", run: () => { close(); host.peek(one.entity!); } });
    if (hrefs.length) list.push({ id: "link", label: many ? `Copy ${hrefs.length} links` : "Copy link", icon: <Copy />, run: () => { navigator.clipboard?.writeText(hrefs.map((t) => window.location.origin + t.href).join("\n")).then(() => host.toast({ title: many ? "Links copied" : "Link copied", body: many ? undefined : one.label })); } });
    if (ents.length) list.push({ id: "name", label: many ? "Copy names" : `Copy “${one.label.length > 30 ? one.label.slice(0, 29) + "…" : one.label}”`, icon: <Copy />, run: () => { navigator.clipboard?.writeText(targets.map((t) => t.label).join("\n")).then(() => host.toast({ title: "Copied", body: many ? `${targets.length} names` : one.label })); } });
    list.push({ id: "ask", label: many ? `Ask Red Hat about these ${targets.length}` : "Ask Red Hat about this", icon: <Sparkles />, ai: true, run: () => { close(); host.ask(many ? `Tell me about ${nameList(targets.map((t) => t.label))}` : `Tell me about ${one.label}`); } });
    return list;
  }, [data, ws, host, close]);

  const tagPlan = useCallback((targets: Row[], tag: string): Plan => {
    const ids = targets.map((t) => t.entity!).filter((e) => e.startsWith("system:")).map((e) => e.slice(7));
    const names = ids.map((id) => data.systems.find((x) => x.id === id)?.hostname ?? id);
    return {
      id: "tag", title: `Tag ${ids.length > 1 ? `${ids.length} systems` : names[0]}`, verb: "Add tag", icon: <Hashtag />,
      changes: [
        <Fragment key="t">Adds the tag <strong>{tag}</strong> to {names.length <= 3 ? names.join(", ") : `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`}</Fragment>,
        `Filter by it any time: type “${tag}” here`,
      ],
      note: "Sample data: tags added here are kept in this browser.",
      apply: () => { const added = ccTags.add(ids, tag); return { toast: `Tagged ${plural(ids.length, "system")}`, body: tag, undo: () => ccTags.remove(added, tag) }; },
    };
  }, [data]);

  const targets = view.t === "actions" || view.t === "tag" ? view.targets : [];
  const subRows = useMemo<Row[]>(() => {
    if (view.t === "actions") {
      const g = targets.length > 1 ? `For all ${targets.length}` : `Actions for ${targets[0].label}`;
      return actionsFor(targets)
        .filter((a) => !q || matchScore(a.label, q) > 0)
        .map((a): Row => ({ id: `do:${a.id}`, group: g, label: a.label, q, icon: a.icon, ai: a.ai, trail: a.keys ? { t: "keys", keys: a.keys } : a.plan || a.tag ? { t: "text", text: a.tag ? "Choose…" : "Preview" } : undefined, run: () => runAction(a) }));
    }
    if (view.t === "tag") {
      const typed = q.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
      const existing = knownTags.filter((t) => !typed || t.includes(typed)).slice(0, 8);
      return [
        ...(typed && !knownTags.includes(typed) ? [{ id: "tag:new", group: "New tag", label: `Create “${typed}”`, icon: <Plus />, run: () => setView({ t: "confirm", plan: tagPlan(targets, typed), back: view }) } as Row] : []),
        ...existing.map<Row>((t) => ({ id: `tag:${t}`, group: "Existing tags", label: t, q: typed, icon: <Hashtag />, trail: { t: "text", text: `${data.systems.filter((x) => x.workspace === ws && (x.tags.includes(t) || (extraTags[x.id] ?? []).includes(t))).length} systems` }, run: () => setView({ t: "confirm", plan: tagPlan(targets, t), back: view }) })),
      ];
    }
    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, q, knownTags, data.systems, ws, extraTags]);

  const shown = view.t === "list" ? (rows.length ? rows : deadEnds) : subRows;
  const groups = useMemo(() => {
    const m = new Map<string, Row[]>();
    for (const r of shown) m.set(r.group, [...(m.get(r.group) ?? []), r]);
    return [...m.entries()];
  }, [shown]);
  const flat = useMemo(() => groups.flatMap(([, rs]) => rs), [groups]);
  const cur = flat[Math.min(active, flat.length - 1)];
  useEffect(() => { setActive(0); }, [q, mode, view.t]);
  useEffect(() => {
    document.getElementById(`${listId}-${Math.min(active, flat.length - 1)}`)?.scrollIntoView({ block: "nearest" });
  }, [active, flat.length, listId]);

  function runAction(a: ActionItem) {
    if (a.plan) { setView({ t: "confirm", plan: a.plan(), back: view }); before.current = before.current || raw; setRaw(""); return; }
    if (a.tag) { setView({ t: "tag", targets }); setRaw(""); return; }
    a.run?.();
  }
  const openActions = (ts: Row[]) => {
    if (!ts.length) return;
    before.current = raw;
    setView({ t: "actions", targets: ts });
    setRaw("");
  };
  const back = () => {
    if (view.t === "confirm") { setView(view.back); return; }
    setView({ t: "list" });
    setRaw(before.current);
    before.current = "";
  };
  const confirm = () => {
    if (view.t !== "confirm") return;
    const res = view.plan.apply();
    if (q || before.current) rememberQuery(before.current || raw);
    close();
    host.toast({ title: res.toast, body: res.body, tone: "success", action: res.undo ? { label: "Undo", run: () => { res.undo!(); host.toast({ title: "Undone", body: view.plan.title }); } } : undefined });
  };
  const togglePick = (r: Row, on?: boolean) => {
    if (!selectable(r)) return;
    setPicked((m) => {
      const n = new Map(m);
      if (on ?? !n.has(r.id)) n.set(r.id, r); else n.delete(r.id);
      return n;
    });
  };
  const ask = () => { if (!q) return; rememberQuery(raw); close(); host.ask(q); };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const mod = e.ctrlKey || e.metaKey;
    if (view.t === "confirm") {
      if (e.key === "Enter") { e.preventDefault(); confirm(); }
      return;
    }
    const n = flat.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const dir = e.key === "ArrowDown" ? 1 : -1;

      if (view.t === "list" && dir === -1 && historyList.length && (!text || histAt >= 0) && (active === 0 || histAt >= 0) && !e.shiftKey) {
        e.preventDefault();
        const next = Math.min(histAt + 1, historyList.length - 1);
        setHistAt(next);
        setRaw(mode + historyList[next]);
        return;
      }
      if (histAt >= 0 && dir === 1 && !e.shiftKey) {
        e.preventDefault();
        const next = histAt - 1;
        setHistAt(next);
        setRaw(next >= 0 ? mode + historyList[next] : mode);
        return;
      }
      e.preventDefault();
      if (!n) return;
      const to = (active + dir + n) % n;
      if (e.shiftKey && view.t === "list") {
        if (cur) togglePick(cur, true);
        if (flat[to]) togglePick(flat[to], true);
      }
      setActive(to);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (!cur) { if (q) ask(); return; }

      if (mod && view.t === "list") {
        if (picked.size) openActions([...picked.values()]);
        else if ((cur.entity || cur.href) && !cur.special) openActions([cur]);
        return;
      }
      if (e.altKey && cur.entity) { close(); host.peek(cur.entity); return; }
      if (view.t === "list" && picked.size) { openActions([...picked.values()]); return; }
      if (e.shiftKey && view.t === "list") { togglePick(cur); return; }
      cur.run();
      return;
    }
    if (e.key.toLowerCase() === "j" && mod && q && view.t === "list") { e.preventDefault(); e.stopPropagation(); ask(); return; }
    const caretEnd = e.currentTarget.selectionStart === e.currentTarget.value.length;

    if (view.t === "list" && !e.shiftKey && !mod && e.key === "ArrowRight" && caretEnd) {
      if (picked.size) { e.preventDefault(); openActions([...picked.values()]); return; }
      if (cur && (cur.entity || cur.href) && !cur.special) { e.preventDefault(); openActions([cur]); return; }
      return;
    }
    if (view.t !== "list" && (e.key === "ArrowLeft" && !text || (e.key === "Backspace" && !text))) { e.preventDefault(); back(); return; }
    if (e.key === "Backspace" && raw.length === 1 && mode) { e.preventDefault(); setRaw(""); }
  };

  const previewRow = view.t === "actions" || view.t === "tag" ? targets[0] : view.t === "confirm" ? null : cur;
  const showPreview = view.t !== "confirm";
  const askTone = view.t === "list" && (mode === "?" || question);
  const selCount = picked.size;
  const scopeIcon = (m: CCMode) => (m === "/" ? <LayoutGrid /> : m === "@" ? <AtSign /> : m === ">" ? <ChevronRight /> : undefined);

  return (
    <Modal
      isOpen={open}
      variant="large"
      position="top"
      aria-label="Command center"
      className="hcc-cc"
      onEscapePress={() => {
        if (view.t !== "list") back();
        else if (selCount) setPicked(new Map());
        else close();
      }}
    >
      <ModalBody className="hcc-cc-body">
        <p className="pf-v6-screen-reader">Search {wsName}, get answers, filter records, and act on them without leaving this window.</p>

        <div className="hcc-cc-field">
          {view.t !== "list" ? (
            <Label color="blue" className="hcc-cc-crumb" icon={<ChevronRight className="hcc-flip" />} onClick={back} aria-label="Back">
              {view.t === "confirm" ? view.plan.title : targets.length > 1 ? `${targets.length} selected` : targets[0].label}
            </Label>
          ) : askTone ? (
            <Sparkles className="hcc-cc-lead" data-ai aria-hidden />
          ) : (
            <Search className="hcc-cc-lead" aria-hidden />
          )}
          <TextInputGroup className="hcc-cc-input">
            <TextInputGroupMain
              innerRef={inputRef}
              role="combobox"
              isExpanded
              aria-controls={listId}
              aria-label="Search or ask"
              value={view.t === "confirm" ? "" : text}
              onChange={(_e, v) => { setHistAt(-1); setRaw(view.t === "list" ? mode + v : v); }}
              placeholder={view.t === "confirm" ? "Press Enter to confirm, Esc to go back" : view.t === "tag" ? "Name a tag, or pick one below" : view.t === "actions" ? "Filter actions" : PLACEHOLDER[mode]}
              inputProps={{
                onKeyDown: onKey,
                readOnly: view.t === "confirm",
                autoComplete: "off",
                spellCheck: false,
                "aria-autocomplete": "list",
                "aria-activedescendant": cur ? `${listId}-${Math.min(active, flat.length - 1)}` : undefined,
              } as React.InputHTMLAttributes<HTMLInputElement>}
            />
          </TextInputGroup>
          {view.t === "list" && q && (
            <Button variant="secondary" size="sm" className="hcc-cc-ask" icon={<Sparkles />} onMouseDown={(e) => e.preventDefault()} onClick={ask} aria-keyshortcuts="Control+J Meta+J">
              Ask <KeyChip keys="Ctrl J" />
            </Button>
          )}
          <KeyChip keys="Esc" />
          <Button variant="plain" size="sm" className="hcc-cc-close" icon={<X />} aria-label="Close command center" onClick={close} />
        </div>

        {view.t === "list" && (
          <div className="hcc-cc-scopes">
            {filtered && parsed ? (
              <div className="hcc-cc-understood" aria-label="Understood as">
                <Filter className="hcc-cc-understood-icon" aria-hidden />
                <LabelGroup numLabels={12} isCompact>
                  <Label isCompact icon={KIND_ICON[filtered.kind]}>{KIND_NOUN[filtered.kind][1][0].toUpperCase() + KIND_NOUN[filtered.kind][1].slice(1)}</Label>
                  {!parsed.filters.some((f) => f.key === "workspace") && <Label isCompact>{wsName}</Label>}
                  {parsed.filters.map((f: CCFilter, i) => (
                    <Label key={i} isCompact variant="outline" icon={f.key === "severity" ? <SevIcon sev={f.value} /> : undefined}
                      onClose={() => setRaw(mode + removeFilterText(text, f))} closeBtnAriaLabel={`Remove ${filterLabel(f, filtered.kind)}`}
                      closeBtnProps={{ onMouseDown: (e: React.MouseEvent) => e.preventDefault() }}>
                      {filterLabel(f, filtered.kind)}
                    </Label>
                  ))}
                </LabelGroup>
              </div>
            ) : (
              <ToggleGroup aria-label="Search in" className="pfk-seg">
                {SCOPES.map((c) => (
                  <ToggleGroupItem
                    key={c.label}
                    isSelected={mode === c.mode || (c.mode === "" && mode === "?")}
                    onMouseDown={(e) => e.preventDefault()}
                    onChange={() => setRaw((mode === c.mode ? "" : c.mode) + text)}
                    icon={scopeIcon(c.mode)}
                    text={<>{c.label}{c.mode && <KeyChip keys={c.mode} />}</>}
                  />
                ))}
              </ToggleGroup>
            )}
          </div>
        )}
        <Divider />

        <div className="hcc-cc-panes" data-preview={showPreview || undefined}>
          {view.t === "confirm" ? (
            <ConfirmSheet plan={view.plan} onConfirm={confirm} onBack={back} />
          ) : (
            <div className="hcc-cc-list" key={view.t}>
              {flat.length ? (
                <Menu id={listId} className="hcc-menu hcc-cc-menu" isPlain aria-label="Results" role="listbox" aria-multiselectable={view.t === "list"}>
                  <MenuContent>
                    {groups.map(([g, rs]) => (
                      <MenuGroup key={g} label={g} labelHeadingLevel="h3">
                        <MenuList aria-label={g} role="group">
                          {rs.map((r) => {
                            const i = flat.indexOf(r);
                            const on = i === Math.min(active, flat.length - 1);
                            const checked = picked.has(r.id);
                            if (r.special === "answer" && r.list) return <AnswerRow key={r.id} id={`${listId}-${i}`} row={r} on={on} onHover={() => setActive(i)} />;
                            const pickable = view.t === "list" && selectable(r);
                            return (
                              <MenuItem
                                key={r.id}
                                itemId={r.id}
                                id={`${listId}-${i}`}
                                role="option"
                                aria-selected={on}
                                aria-checked={pickable ? checked : undefined}
                                isFocused={on}
                                className="hcc-cc-row"
                                data-ai={r.ai || undefined}
                                onMouseMove={() => { if (!on) setActive(i); }}
                                onMouseDown={(e: React.MouseEvent) => e.preventDefault()}
                                onClick={(e: React.MouseEvent) => { if (e.shiftKey && view.t === "list") { togglePick(r); return; } if (picked.size && pickable) { togglePick(r); return; } r.run(); }}
                                icon={
                                  <span className="hcc-cc-tile" data-checked={checked || undefined} data-ai={r.ai || undefined}
                                    title={pickable ? (checked ? "Deselect" : "Select (Shift+click)") : undefined}
                                    onClick={(e) => { if (pickable) { e.stopPropagation(); togglePick(r); } }}>
                                    {checked ? <Check /> : r.icon}
                                  </span>
                                }
                                description={r.meta}
                              >
                                <span className="hcc-cc-line">
                                  <span className="hcc-cc-label" data-mono={r.mono || undefined}><Highlight text={r.label} q={r.q} /></span>
                                  <span className="hcc-cc-trail">
                                    {r.trail?.t === "keys" ? <KeyChip keys={r.trail.keys} /> : r.trail?.t === "sev" ? <><SevIcon sev={r.trail.sev} /><span>{SEV_LABEL[r.trail.sev]}</span></> : r.trail?.t === "text" ? <span className="hcc-cc-trail-text">{r.trail.text}</span> : null}
                                  </span>
                                </span>
                              </MenuItem>
                            );
                          })}
                        </MenuList>
                      </MenuGroup>
                    ))}
                  </MenuContent>
                </Menu>
              ) : (
                <p className="hcc-cc-none" id={listId}>{view.t === "actions" ? "No action matches that." : mode === "?" ? "Type a question and press Enter." : "Start typing to search."}</p>
              )}
            </div>
          )}
          {showPreview && (
            <aside aria-label="Preview" className="hcc-cc-preview">
              <Preview
                key={previewRow?.id ?? "none"}
                row={previewRow}
                many={view.t !== "list" ? targets.length : selCount}
                pickedRows={view.t !== "list" ? targets : [...picked.values()]}
                host={host}
                facts={facts}
                extraTags={extraTags}
                actions={previewRow && view.t === "list" && !previewRow.special && (previewRow.entity || previewRow.href) ? actionsFor(selCount && picked.has(previewRow.id) ? [...picked.values()] : [previewRow]) : []}
                onAction={(a) => { const ts = selCount && previewRow && picked.has(previewRow.id) ? [...picked.values()] : previewRow ? [previewRow] : []; if (a.plan) { before.current = raw; setView({ t: "confirm", plan: a.plan(), back: { t: "list" } }); setRaw(""); } else if (a.tag) { before.current = raw; setView({ t: "tag", targets: ts }); setRaw(""); } else a.run?.(); }}
              />
            </aside>
          )}
        </div>

        <Divider />
        <div className="hcc-cc-foot">
          {view.t === "confirm" ? (
            <><span><KeyChip keys="↵" /> confirm</span><span><KeyChip keys="Esc" /> back</span></>
          ) : selCount && view.t === "list" ? (
            <>
              <Label color="blue" isCompact>{selCount} selected</Label>
              <span><KeyChip keys="→" /> or <KeyChip keys="Ctrl ↵" /> actions</span>
              <span><KeyChip keys={["Shift", "↑", "↓"]} /> select more</span>
              <Button variant="link" isInline size="sm" className="hcc-cc-end" onMouseDown={(e) => e.preventDefault()} onClick={() => setPicked(new Map())}>Clear <KeyChip keys="Esc" /></Button>
            </>
          ) : (
            <>
              <span><KeyChip keys={["↑", "↓"]} /> move</span>
              <span><KeyChip keys="↵" /> {view.t === "list" ? "open" : "choose"}</span>
              {view.t === "list" && cur && (cur.entity || cur.href) && !cur.special && <span className="hcc-cc-wide"><KeyChip keys="→" /> or <KeyChip keys="Ctrl ↵" /> actions</span>}
              {view.t === "list" && cur && selectable(cur) && <span className="hcc-cc-wide"><KeyChip keys={["Shift", "↓"]} /> select</span>}
              {view.t !== "list" && <span><KeyChip keys="Esc" /> back</span>}
              <span className="hcc-cc-end hcc-cc-status" aria-live="polite">
                {view.t === "list" && !q && !mode && historyList.length ? <><KeyChip keys="↑" /> recent searches</> : view.t === "list" && deadEnds.length ? <>No matches · {plural(flat.length, "suggestion")}</> : view.t === "list" && (q || mode) ? <>{plural(flat.filter((r) => !r.ai).length, "result")} in {filtered ? filtered.wsName : wsName}</> : view.t === "list" ? <>Searching {wsName}</> : null}
              </span>
            </>
          )}
        </div>
      </ModalBody>
    </Modal>
  );
}

function AnswerRow({ id, row, on, onHover }: { id: string; row: Row; on: boolean; onHover: () => void }) {
  const list = row.list!;
  const names = list.items.slice(0, 3).map((x) => x.label);
  const more = list.total - names.length;
  return (
    <li id={id} role="option" aria-selected={on} data-active={on || undefined} className="hcc-cc-answer" onMouseMove={() => { if (!on) onHover(); }} onMouseDown={(e) => e.preventDefault()} onClick={row.run}>
      <div className="hcc-cc-answer-top">
        <span className="hcc-cc-figure" aria-label={`${list.total}`}>{list.total.toLocaleString()}</span>
        <div className="hcc-cc-answer-text">
          <p className="hcc-cc-answer-phrase">{list.phrase[0].toUpperCase() + list.phrase.slice(1)}</p>
          <p className="hcc-cc-subtle">
            {list.total === 0 ? "Nothing matches right now." : <>{names.map((n, i) => <Fragment key={n}>{i > 0 && (i === names.length - 1 && more <= 0 ? " and " : ", ")}<span className="hcc-cc-ident">{n}</span></Fragment>)}{more > 0 ? ` and ${more} more` : ""}</>}
          </p>
        </div>
      </div>
      <div className="hcc-cc-answer-foot">
        <span className="hcc-cc-ai-text"><Sparkles />Answered from {list.wsName}’s records</span>
        <span className="hcc-cc-end">{list.exact ? "Open this list" : "Open the closest list"} <KeyChip keys="↵" /></span>
      </div>
    </li>
  );
}

function ConfirmSheet({ plan, onConfirm, onBack }: { plan: Plan; onConfirm: () => void; onBack: () => void }) {
  return (
    <div className="hcc-cc-confirm">
      <div className="hcc-cc-confirm-in">
        <div className="hcc-cc-confirm-head">
          <span className="hcc-cc-tile">{plan.icon}</span>
          <div>
            <span className="hcc-cc-subtle">Before you confirm</span>
            <h3 className="hcc-cc-confirm-title">{plan.title}</h3>
          </div>
        </div>
        <Card isCompact className="pfc-card hcc-cc-well">
          <CardBody>
            <span className="hcc-cc-subtle hcc-cc-strong">What will change</span>
            <ul className="hcc-cc-changes">
              {plan.changes.map((c, i) => <li key={i}><Check aria-hidden /><span>{c}</span></li>)}
            </ul>
          </CardBody>
        </Card>
        <p className="hcc-cc-subtle hcc-cc-undo"><RotateCcw aria-hidden />You can undo this from the message that appears afterwards.{plan.note ? ` ${plan.note}` : ""}</p>
        <div className="hcc-cc-confirm-actions">
          <Button variant="primary" onClick={onConfirm}>{plan.verb} <KeyChip keys="↵" /></Button>
          <Button variant="tertiary" onClick={onBack}>Back</Button>
          {plan.secondary && <Button variant="link" className="hcc-cc-end" icon={<ArrowRight />} iconPosition="end" onClick={plan.secondary.run}>{plan.secondary.label}</Button>}
        </div>
      </div>
    </div>
  );
}

function Meter({ label, pct, tone }: { label: string; pct: number | null; tone?: "warn" | "crit" }) {

  if (pct === null) return <Facts rows={[[label, NO_DATA]]} />;
  return (
    <Progress className="hcc-cc-meter" title={label} value={Math.max(0, Math.min(100, pct))} size={ProgressSize.sm}
      measureLocation={ProgressMeasureLocation.top} variant={tone === "crit" ? ProgressVariant.danger : tone === "warn" ? ProgressVariant.warning : undefined}
      aria-label={`${label} ${pct}%`} />
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <DescriptionList isHorizontal isCompact className="hcc-cc-facts">
      {rows.map(([k, v]) => (
        <DescriptionListGroup key={k}><DescriptionListTerm>{k}</DescriptionListTerm><DescriptionListDescription>{v}</DescriptionListDescription></DescriptionListGroup>
      ))}
    </DescriptionList>
  );
}

function Band({ sev, eyebrow, title, sub, mono, status }: { sev?: Severity | "none"; eyebrow: string; title: string; sub?: string; mono?: boolean; status?: ReactNode }) {
  return (
    <Card isCompact className="pfc-card hcc-cc-band" data-sev={sev ?? "none"}>
      <CardBody>
        <div className="hcc-cc-band-top"><span className="hcc-cc-subtle">{eyebrow}</span>{status}</div>
        <p className="hcc-cc-band-title" data-mono={mono || undefined}>{title}</p>
        {sub && <p className="hcc-cc-subtle">{sub}</p>}
      </CardBody>
    </Card>
  );
}

function SevWord({ sev }: { sev: Severity }) {
  return <span className="hcc-cc-sevword" data-sev={sev}><SevIcon sev={sev} />{SEV_LABEL[sev]}</span>;
}

function Preview({ row, many, pickedRows, host, facts, extraTags, actions, onAction }: {
  row?: Row | null; many: number; pickedRows: Row[]; host: CCHost; facts: ReturnType<typeof makeFacts>; extraTags: Record<string, string[]>; actions: ActionItem[]; onAction: (a: ActionItem) => void;
}) {
  const { data, ws, now } = host;
  if (many > 1) {
    return (
      <div className="hcc-cc-pv">
        <Band eyebrow="Selection" title={`${many} selected`} sub="One action covers all of them. Press → to see what you can do." />
        <ul className="hcc-cc-picked">
          {pickedRows.slice(0, 10).map((r) => (
            <li key={r.id}><Check aria-hidden /><span className="hcc-cc-truncate" data-mono={r.mono || undefined}>{r.label}</span>{r.trail?.t === "sev" && <span className="hcc-cc-end"><SevIcon sev={r.trail.sev} /></span>}</li>
          ))}
          {pickedRows.length > 10 && <li className="hcc-cc-subtle">and {pickedRows.length - 10} more</li>}
        </ul>
      </div>
    );
  }
  if (!row) return null;
  const order = ["fix", "ack", "peek", "open"];
  const buttons = actions.filter((a) => order.includes(a.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)).slice(0, 3);
  const actionBar = buttons.length > 0 && (
    <div className="hcc-cc-pv-actions">
      {buttons.map((a, i) => (
        <Button key={a.id} size="sm" variant={i === 0 && (a.id === "fix" || a.id === "ack") ? "secondary" : "tertiary"} className={i === 0 && (a.id === "fix" || a.id === "ack") ? "hcc-cc-soft" : undefined} icon={a.icon} onMouseDown={(e) => e.preventDefault()} onClick={() => onAction(a)}>
          {a.label.replace(/ for \d+ systems?$/, "")}
        </Button>
      ))}
    </div>
  );

  const entity = row.entity;
  const kind = entity?.slice(0, entity.indexOf(":")) as Kind | undefined;
  const id = entity?.slice(entity.indexOf(":") + 1);

  if (row.special === "answer" || row.special === "filter") {
    const list = row.list!;
    const counts = SEV_ORDER.map((sv) => ({ sv, n: list.items.filter((x) => x.severity === sv).length })).filter((x) => x.n);
    return (
      <div className="hcc-cc-pv">
        <Band eyebrow={row.special === "answer" ? "Answer" : "Filtered list"} title={`${list.total.toLocaleString()} ${KIND_NOUN[list.kind][list.total === 1 ? 0 : 1]}`} sub={list.phrase[0].toUpperCase() + list.phrase.slice(1)} />
        {counts.length > 0 && <SevStack counts={counts} />}
        <Breakdown list={list} host={host} />
        <p className="hcc-cc-subtle">{list.exact ? "Enter opens this exact list." : "Enter opens the closest list page. It can't apply every filter yet, so the full match is shown here."}</p>
      </div>
    );
  }

  if (kind === "system" && id) {
    const x = data.systems.find((y) => y.id === id);
    if (x) {
      const fs = facts.findingsFor(x.id);
      const worst = fs[0]?.severity;
      const stale = facts.isStale(x);
      const cves = facts.cvesFor(x.workspace, x.id).length;
      const counts = SEV_ORDER.map((sv) => ({ sv, n: fs.filter((f) => f.severity === sv).length })).filter((c) => c.n);
      const tags = [...x.tags, ...(extraTags[x.id] ?? [])];
      return (
        <div className="hcc-cc-pv">
          <Band sev={worst} eyebrow="RHEL system" title={x.hostname} mono sub={`${x.os} · ${x.role} · ${x.ipv4}`} status={worst ? <SevWord sev={worst} /> : <span className="hcc-cc-subtle">No recommendations</span>} />
          <Facts rows={[
            ["Check-in", <span key="c" className="hcc-cc-checkin" data-stale={stale || undefined}>{stale ? NO_CHECKIN_LABEL : "Reporting"} · {relTime(x.lastSeen, now)}</span>],
            ["Recommendations", fs.length],
            ["CVEs", cves],
            ...(x.clusterId ? [["Cluster", data.clusters.find((c) => c.id === x.clusterId)?.displayName ?? x.clusterId] as [string, ReactNode]] : []),
          ]} />
          {counts.length > 0 && <SevStack counts={counts} />}
          {fs[0] && <p className="hcc-cc-subtle"><span className="hcc-cc-strong-text">Most pressing:</span> {fs[0].title}{fs[0].playbook ? ". A playbook can fix it." : "."}</p>}
          {tags.length > 0 && <LabelGroup numLabels={8} isCompact>{tags.map((t) => <Label key={t} isCompact>{t}</Label>)}</LabelGroup>}
          {actionBar}
        </div>
      );
    }
  }
  if (kind === "cluster" && id) {
    const c = data.clusters.find((y) => y.id === id);
    if (c) {
      const ready = c.nodes.filter((n) => n.status === "Ready").length;
      const sev: Severity | "none" = c.health === "degraded" ? "important" : c.health === "warning" ? "moderate" : c.health === "unknown" ? "low" : "none";
      return (
        <div className="hcc-cc-pv">
          <Band sev={sev} eyebrow={`${c.type} cluster`} title={c.displayName} mono sub={`${c.version} · ${c.provider} · ${c.region}`}
            status={<span className="hcc-cc-sevword" data-sev={sev}>{c.health === "healthy" ? <CheckCircleSolid className="hcc-cc-ok" /> : c.health === "unknown" ? <CircleHelp /> : <WarningTriangleSolid className="hcc-cc-sev" data-sev={sev} />}{c.health[0].toUpperCase() + c.health.slice(1)}</span>} />
          {c.healthReason && <p className="hcc-cc-subtle">{c.healthReason}</p>}
          <div className="hcc-cc-meters">
            <Meter label="CPU" pct={usagePct(c.health, c.cpuUsedPct)} tone={c.cpuUsedPct > 85 ? "warn" : undefined} />
            <Meter label="Memory" pct={usagePct(c.health, c.memUsedPct)} tone={c.memUsedPct > 85 ? "warn" : undefined} />
          </div>
          <Facts rows={[["Nodes ready", `${ready} of ${c.nodes.length}`]]} />
          {actionBar}
        </div>
      );
    }
  }
  if (kind === "finding" && id) {
    const f = data.findings.find((y) => y.id === id);
    if (f) {
      return (
        <div className="hcc-cc-pv">
          <Band sev={f.severity} eyebrow={`Recommendation · ${f.category}`} title={f.title} status={<SevWord sev={f.severity} />} />
          <p className="hcc-cc-subtle hcc-cc-clamp">{f.summary}</p>
          <Facts rows={[
            ["Affects", `${plural(f.affectedSystemIds.length, "system")}${f.newlyAffectedSystemIds.length ? `, ${f.newlyAffectedSystemIds.length} new` : ""}`],
            ["Fix", f.playbook ? "Playbook available" : "Manual steps"],
            ["Restart", f.rebootRequired ? "Required" : "Not needed"],
          ]} />
          {actionBar}
        </div>
      );
    }
  }
  if (kind === "cve" && id) {
    const c = data.cves.find((y) => y.id.toLowerCase() === id.toLowerCase());
    if (c) {
      return (
        <div className="hcc-cc-pv">
          <Band sev={c.severity} eyebrow="CVE" title={c.id} mono sub={c.title} status={<SevWord sev={c.severity} />} />
          <Progress className="hcc-cc-meter" title="CVSS" value={c.cvss * 10} label={`${c.cvss.toFixed(1)} / 10`} size={ProgressSize.sm} measureLocation={ProgressMeasureLocation.top}
            variant={c.cvss >= 9 ? ProgressVariant.danger : c.cvss >= 7 ? ProgressVariant.warning : undefined} aria-label={`CVSS ${c.cvss}`} />
          <Facts rows={[["Systems here", c.rhelSystems[ws]?.length ?? 0], ["Clusters here", c.clusters[ws]?.length ?? 0]]} />
          {actionBar}
        </div>
      );
    }
  }
  if (kind === "job" && id) {
    const j = data.jobs.find((y) => y.id === id);
    if (j) {
      return (
        <div className="hcc-cc-pv">
          <Band sev={j.status === "failed" ? "important" : "none"} eyebrow={`Job #${j.number}`} title={j.template} sub={j.inventory} status={<span className="hcc-cc-strong-text">{j.status[0].toUpperCase() + j.status.slice(1)}</span>} />
          <Facts rows={[["Started", relTime(j.startedAt, now)], ["Duration", `${Math.round(j.durationSec / 60)} min`], ...(j.failedHost ? [["Failed on", j.failedHost] as [string, ReactNode]] : [])]} />
          {j.message && <p className="hcc-cc-subtle">{j.message}</p>}
          {actionBar}
        </div>
      );
    }
  }

  return (
    <div className="hcc-cc-pv">
      <Band eyebrow={row.group} title={row.label} sub={row.about ?? row.meta} />
      {row.trail?.t === "keys" && <div className="hcc-cc-subtle hcc-cc-inline">Shortcut <KeyChip keys={row.trail.keys} /></div>}
      {row.ai && <p className="hcc-cc-subtle">Ask opens beside the page, with what you are looking at as context.</p>}
      {actionBar}
    </div>
  );
}

function SevStack({ counts }: { counts: { sv: Severity; n: number }[] }) {
  const total = counts.reduce((a, c) => a + c.n, 0);
  return (
    <div className="hcc-cc-sevstack">
      <div className="hcc-cc-stack" role="img" aria-label={counts.map((c) => `${c.n} ${SEV_LABEL[c.sv].toLowerCase()}`).join(", ")}>
        {counts.map((c) => <span key={c.sv} data-sev={c.sv} style={{ width: `${(c.n / total) * 100}%` }} />)}
      </div>
      <div className="hcc-cc-stack-key">
        {counts.map((c) => <span key={c.sv}><SevIcon sev={c.sv} />{c.n} {SEV_LABEL[c.sv].toLowerCase()}</span>)}
      </div>
    </div>
  );
}

function Breakdown({ list, host }: { list: FilteredList; host: CCHost }) {
  const { data, now } = host;
  if (!list.total) return null;
  const ids = list.items.map((x) => x.id);
  const tally = (keys: string[]) => {
    const m = new Map<string, number>();
    keys.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  let title = "";
  let groups: [string, number][] = [];
  let line = (_id: string) => "";
  if (list.kind === "system") {
    const xs = ids.map((id) => data.systems.find((y) => y.id === id)!).filter(Boolean);
    title = "By role";
    groups = tally(xs.map((x) => x.role));
    line = (id) => { const x = data.systems.find((y) => y.id === id); return x ? relTime(x.lastSeen, now) : ""; };
  } else if (list.kind === "cluster") {
    const xs = ids.map((id) => data.clusters.find((y) => y.id === id)!).filter(Boolean);
    title = "By provider";
    groups = tally(xs.map((x) => x.provider));
    line = (id) => { const c = data.clusters.find((y) => y.id === id); return c ? c.region : ""; };
  } else if (list.kind === "finding") {
    const xs = ids.map((id) => data.findings.find((y) => y.id === id)!).filter(Boolean);
    title = "By category";
    groups = tally(xs.map((x) => x.category));
    line = (id) => { const f = data.findings.find((y) => y.id === id); return f ? plural(f.affectedSystemIds.length, "system") : ""; };
  } else if (list.kind === "cve") {
    title = "By CVSS";
    groups = tally(ids.map((id) => { const c = data.cves.find((y) => y.id === id); return !c ? "" : c.cvss >= 9 ? "9 and above" : c.cvss >= 7 ? "7 to 8.9" : "Below 7"; }).filter(Boolean));
    line = (id) => { const c = data.cves.find((y) => y.id === id); return c ? `CVSS ${c.cvss}` : ""; };
  } else {
    const xs = ids.map((id) => data.jobs.find((y) => y.id === id)!).filter(Boolean);
    title = "By template";
    groups = tally(xs.map((x) => x.template));
    line = (id) => { const j = data.jobs.find((y) => y.id === id); return j ? relTime(j.startedAt, now) : ""; };
  }
  const top = groups.slice(0, 3);
  const rest = list.total - top.reduce((a, [, n]) => a + n, 0);
  return (
    <>
      {top.length > 1 || (top.length === 1 && list.total > 1) ? (
        <div className="hcc-cc-meters">
          <span className="hcc-cc-subtle">{title}</span>
          {top.map(([k, n]) => (
            <Progress key={k} className="hcc-cc-meter" title={k} value={(n / list.total) * 100} label={String(n)} size={ProgressSize.sm} measureLocation={ProgressMeasureLocation.top} aria-label={`${k}: ${n}`} />
          ))}
          {rest > 0 && <span className="hcc-cc-subtle">and {rest} more in other groups</span>}
        </div>
      ) : null}
      <div className="hcc-cc-meters">
        <span className="hcc-cc-subtle">{list.total > 5 ? "First 5" : "All of them"}</span>
        <ul className="hcc-cc-picked">
          {list.items.slice(0, 5).map((x) => (
            <li key={x.id}>
              {x.severity ? <SevIcon sev={x.severity} /> : <span className="hcc-cc-sev" />}
              <span className="hcc-cc-truncate" data-mono={list.kind !== "finding" || undefined}>{x.label}</span>
              <span className="hcc-cc-end hcc-cc-subtle">{line(x.id)}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
