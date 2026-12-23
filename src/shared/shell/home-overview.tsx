"use client";

import { withBase } from "@shared/static/base-path";
import Link from "next/link";
import { useContext, useMemo, useState } from "react";
import { Button, Dropdown, DropdownItem, DropdownList } from "@patternfly/react-core";
import { toast, useAwaySince, useInbox, useNow, type InboxItem } from "@a/data/os-store";
import { useRecents } from "@a/data/stores";
import { CLUSTERS, CVES, FINDINGS, JOBS, NOTIFICATIONS, SYSTEMS } from "@a/data/seed/records";
import { FIXTURE_NOW } from "@a/data/seed/clock";
import { CONSOLE_GUIDE } from "@a/data/seed/get-started";
import { SERVICE_BY_ID } from "@a/data/seed/services";
import type { Severity, ServiceId } from "@a/data/types";
import { useGuideProgress } from "@a/features/get-started/progress";
import { SeverityIcon, severityLabel } from "@a/components/app/status";
import { ServiceLogo } from "@a/components/app/service-logo";
import { num, plural, relTime } from "@a/lib/format";
import { useVerifiedFixes } from "@shared/remediation/runs";
import { CHECKING_IN_LABEL, NO_CHECKIN_LABEL, TREND_PTS, estateMetrics, sinceMetrics } from "@shared/metrics";
import { Card, CardFootLink, CardLink, KpiBar, KpiFigure, MetricList } from "@shared/kit/kit";
import { Lbl } from "@shared/pf/Lbl";
import { PlanFixButton } from "@shared/console/ShellExtras";
import {
  ArrowDown, ArrowUp, CalendarCheck, ChevronDown, ChevronsUpDown, CircleCheck, Dashboard as DashboardIcon, History, Hourglass, Layers,
  Search, Server, Sparkles, Wallet, WarningTriangleSolid,
} from "@shared/icons";
import { EllipsisHIcon, ThLargeIcon } from "@shared/pf/pf-icons";
import { openShell } from "./events";
import { shell } from "./state";
import { wsHref } from "./model";
import { CustomizeBar, DragCtx, SlotCtx, WidgetControls, saveDash, toggleMinimized, useDash, useDashDraft, useMinimized, useSlot, type DashDraft } from "./home-customize";
import { Minus } from "@shared/icons";
import { PlusIcon } from "@shared/pf/pf-icons";

const DAY = 86_400_000;
const WEEK = 7 * DAY;
const LONG = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
const SHORT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const SHORT_Y = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const exactDate = (t: number, now: number) => (new Date(t).getUTCFullYear() === new Date(now).getUTCFullYear() ? SHORT : SHORT_Y).format(t);

const sinceLastVisit = (away: number) => (FIXTURE_NOW - away < WEEK ? FIXTURE_NOW - 3 * WEEK : away);
const DATA = { systems: SYSTEMS, clusters: CLUSTERS, findings: FINDINGS, jobs: JOBS, cves: CVES };
const SEV_WEIGHT: Record<Severity, number> = { critical: 8, important: 4, moderate: 2, low: 1 };
const short = (id: ServiceId) => SERVICE_BY_ID[id]?.shortName ?? SERVICE_BY_ID[id]?.name ?? id;
const ask = () => shell.setAsk(true);

const em = (Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>) => <Icon width="1em" height="1em" className="pf-v6-svg" aria-hidden />;

type W = 1 | 2 | 4;
type H = "s" | "m";

const ROWS: Record<H, [number, number]> = { s: [2, 1], m: [5, 4] };
function fit<T>(items: T[], h: H) {
  const [all, withFoot] = ROWS[h];
  return items.length <= all ? { shown: items, more: 0 } : { shown: items.slice(0, withFoot), more: items.length - withFoot };
}

function Widget({ w, h, title, href, subtitle, link, footer, hero, children, wid }: {
  w: W; h: H; title: string; href?: string; subtitle?: React.ReactNode; hero?: boolean;

  wid?: string;
  link?: { label: string; href?: string; onClick?: () => void }; footer?: { label: string; href?: string; onClick?: () => void };
  children: React.ReactNode;
}) {
  const slot = useSlot();
  const drag = useContext(DragCtx);
  const [over, setOver] = useState(false);
  const minimized = useMinimized();
  if (wid && slot && slot.id !== wid) return null;
  const edit = slot?.edit ?? null;
  const id = slot?.id ?? "";

  const dnd = edit ? {
    draggable: true,
    onDragStart: (e: React.DragEvent) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); drag.set(id); },
    onDragEnd: () => { drag.set(null); setOver(false); },
    onDragOver: (e: React.DragEvent) => { if (drag.dragging && drag.dragging !== id) { e.preventDefault(); setOver(true); } },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setOver(false); if (drag.dragging) edit.drop(drag.dragging, { before: id }); drag.set(null); },
  } : {};

  const min = !edit && !!id && minimized.includes(id);
  const fold = id ? (
    <Button variant="plain" className="hcc-iconbtn hcc-dash-min" aria-label={`${min ? "Expand" : "Minimize"} ${title}`} aria-expanded={!min} icon={min ? <PlusIcon /> : em(Minus)} onClick={() => toggleMinimized(id)} />
  ) : null;
  return (
    <li className="hcc-dash-cell" data-w={w} data-h={h} data-min={min || undefined} data-edit={edit ? "" : undefined} data-over={over || undefined} data-dragging={(edit && drag.dragging === id) || undefined} {...dnd}>
      <Card
        flush
        title={href && !edit ? <Link href={href} className="hcc-dash-title">{title}</Link> : title}
        subtitle={subtitle}
        className={hero ? "hcc-dash-card hcc-dash-hero" : "hcc-dash-card"}
        action={edit ? <WidgetControls title={title} /> : <span className="hcc-dash-acts">{fold}{link && !min && <CardLink href={link.href} onClick={link.onClick}>{link.label}</CardLink>}</span>}
        footer={footer && !min ? <CardFootLink href={footer.href} onClick={footer.onClick}>{footer.label}</CardFootLink> : undefined}
      >
        {min ? null : children}
      </Card>
    </li>
  );
}

function Rows({ n, children }: { n: number; children: React.ReactNode }) {
  return <ul className="hcc-dash-rows" data-rows={n}>{children}</ul>;
}

type Pick = { id: string; severity: Severity; kind: string; service: ServiceId; title: string; why: string; reach: number; noun: string; rising: number; live: boolean; href: string; fix: boolean; act: string };

const findingOf = (i: InboxItem) => {
  const m = i.action.href.match(/advisor\/recommendations\/([^?/]+)/);
  return m ? FINDINGS.find((f) => f.id === m[1]) : undefined;
};

function usePicks(ws: string, inbox: InboxItem[]): Pick[] {
  return useMemo(() => {
    const known = new Set(SYSTEMS.filter((s) => s.workspace === ws).map((s) => s.id));
    const out: (Pick & { score: number })[] = [];
    for (const it of inbox) {
      if (it.state !== "open" || it.severity !== "critical" || findingOf(it)) continue;
      out.push({ id: it.id, severity: it.severity, kind: it.resource.kind, service: it.service, title: it.title, why: it.why, reach: 1, noun: it.resource.kind.toLowerCase(), rising: 0, live: it.fresh, href: `/${ws}${it.action.href}`, fix: false, act: it.action.label, score: 1000 });
    }
    for (const f of FINDINGS) {
      if (f.workspace !== ws) continue;
      const systems = f.affectedSystemIds.filter((id) => known.has(id)).length;
      const reach = f.service === "openshift" ? Math.max(f.relatedClusterIds.length, 1) : systems;
      out.push({ id: f.id, severity: f.severity, kind: f.category, service: f.service, title: f.title, why: f.why, reach, noun: f.service === "openshift" ? "cluster" : "system", rising: f.newlyAffectedSystemIds.length, live: false, href: `/${ws}/${f.service}/advisor/recommendations/${f.id}`, fix: f.playbook, act: "Review", score: SEV_WEIGHT[f.severity] * Math.max(1, reach) + f.newlyAffectedSystemIds.length * 3 });
    }
    return out.sort((a, b) => SEV_WEIGHT[b.severity] - SEV_WEIGHT[a.severity] || b.score - a.score);
  }, [ws, inbox]);
}

function Insights({ ws, inbox }: { ws: string; inbox: InboxItem[] }) {
  const picks = usePicks(ws, inbox);
  const [lead, ...rest] = picks;
  const next = rest.slice(0, 2);
  const by = (s: Severity) => picks.filter((p) => p.severity === s).length;
  const counts = (["critical", "important", "moderate"] as const).map((s) => (by(s) ? `${num(by(s))} ${s}` : "")).filter(Boolean);
  const recs = `/${ws}/rhel/advisor/recommendations`;
  return (
    <Widget w={4} h="s" hero title="Insights" href={recs} subtitle={picks.length ? counts.join(" · ") : "Nothing stands out"} link={{ label: "All recommendations", href: recs }}>
      {!lead ? <p className="hcc-dash-empty">Nothing stands out in this workspace right now.</p> : (
        <div className="hcc-dash-insights">
          <article className="hcc-dash-lead" data-sev={lead.severity}>
            <span className="hcc-dash-meta">
              <SeverityIcon severity={lead.severity} />
              <span className="hcc-dash-strong">{severityLabel(lead.severity)}</span>
              <span className="hcc-dash-muted hcc-dash-trunc">· {lead.kind} · {short(lead.service)}</span>
            </span>
            <Link href={lead.href} className="hcc-dash-lead-title" title={lead.title}>{lead.title}</Link>
            <p className="hcc-dash-muted hcc-dash-clamp1" title={lead.why}>{lead.why}</p>
            <span className="hcc-dash-lead-foot">
              <span className="hcc-dash-meta">
                <span className="hcc-dash-reach">{plural(lead.reach, lead.noun)}</span>
                {lead.live ? <Lbl tone="new">New</Lbl> : lead.rising > 0
                  ? <span className="hcc-dash-warn hcc-dash-xs"><ArrowUp aria-hidden /> {num(lead.rising)} new this week</span>
                  : <span className="hcc-dash-muted hcc-dash-xs">No new {lead.noun}s this week</span>}
              </span>
              <span className="hcc-dash-acts">
                <Button variant="plain" size="sm" className="hcc-dash-ai" icon={em(Sparkles)} aria-label={`See why: ${lead.title}`} onClick={ask}>See why</Button>
                {lead.fix ? <PlanFixButton size="sm" /> : <Button variant="tertiary" size="sm" component={Link as unknown as "a"} {...({ href: lead.href } as object)}>{lead.act}</Button>}
              </span>
            </span>
          </article>
          {next.length > 0 && (
            <ol className="hcc-dash-next" aria-label="Next">
              {next.map((p) => (
                <li key={p.id}>
                  <span className="hcc-dash-meta hcc-dash-xs">
                    <SeverityIcon severity={p.severity} />
                    <span className="hcc-dash-strong">{severityLabel(p.severity)}</span>
                    <span className="hcc-dash-muted hcc-dash-trunc">· {plural(p.reach, p.noun)}{p.rising ? `, ${num(p.rising)} new` : ""}</span>
                  </span>
                  <span className="hcc-dash-line">
                    <Link href={p.href} className="hcc-dash-link hcc-dash-trunc" title={p.title}>{p.title}</Link>
                    <Button variant="plain" size="sm" className="hcc-dash-ai hcc-dash-ai-xs" icon={em(Sparkles)} aria-label={`See why: ${p.title}`} onClick={ask}>See why</Button>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </Widget>
  );
}

function WhatChanged({ ws, since }: { ws: string; since: number }) {
  const verified = useVerifiedFixes(ws).runs;
  const f = useMemo(() => sinceMetrics(DATA, ws, FIXTURE_NOW, since, verified), [ws, since, verified]);
  const tiles: { label: string; value: number; before: number; worse: "up" | "down" | null; href: string }[] = [
    { label: "New risks", value: f.newRisks, before: f.before.newRisks, worse: "up", href: `/${ws}/rhel/advisor/recommendations` },
    { label: "Fixed", value: f.fixed, before: f.before.fixed, worse: "down", href: `/${ws}/rhel/remediations` },
    { label: "New systems", value: f.newSystems, before: f.before.newSystems, worse: null, href: `/${ws}/rhel/inventory/systems` },
    { label: "Stopped checking in", value: f.stopped, before: f.before.stopped, worse: "up", href: `/${ws}/rhel/inventory/systems` },
    { label: "Failed jobs", value: f.failedJobs, before: f.before.failedJobs, worse: "up", href: `/${ws}/ansible/analytics/job-explorer?status=failed` },
  ];
  return (
    <Widget w={4} h="s" title="What changed" subtitle="Since your last visit, each figure against the visit before">
      <ul className="hcc-dash-tiles">
        {tiles.map((t) => {
          const diff = t.value - t.before;
          const dir = diff > 0 ? "up" : diff < 0 ? "down" : null;
          const Dir = dir === "up" ? ArrowUp : ArrowDown;
          const verdict = !dir || !t.worse ? null : dir === t.worse ? "worse" : "better";
          return (
            <li key={t.label}>
              <Link href={t.href} className="hcc-dash-tile">
                <span className="hcc-dash-tile-label">{t.label}</span>
                <span className="hcc-dash-tile-num">{num(t.value)}</span>
                <span className="hcc-dash-numeral">{num(t.value)}</span>
                <span className="hcc-dash-tile-diff" data-verdict={verdict ?? undefined}>
                  {dir && <Dir aria-hidden />}
                  <span className="hcc-dash-trunc">{dir ? `${num(Math.abs(diff))} ${dir === "up" ? "more" : "fewer"}` : "Same as before"}{verdict && <span className="hcc-dash-strong">{` · ${verdict}`}</span>}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Widget>
  );
}

const SUBSCRIPTIONS = {
  active: 42, expiringSoon: 3, expired: 1, future: 2,
  contracts: [
    { id: "sub-1", name: "Red Hat Enterprise Linux Server, Premium (50 sockets)", ends: 9, status: "expiring" },
    { id: "sub-2", name: "OpenShift Container Platform, Standard (64 cores)", ends: 23, status: "expiring" },
    { id: "sub-3", name: "Ansible Automation Platform, Premium (500 nodes)", ends: 41, status: "expiring" },
    { id: "sub-4", name: "Smart Management add-on (25 systems)", ends: -6, status: "expired" },
    { id: "sub-5", name: "RHEL for SAP Solutions (12 sockets)", ends: 74, status: "future" },
  ],
};
const RHEL_PHASE_END: Record<string, { what: string; in: number }> = {
  "RHEL 8.8": { what: "Extended Update Support ended", in: -12 },
  "RHEL 9.2": { what: "Extended Update Support ends", in: 26 },
  "RHEL 9.4": { what: "Extended Update Support ends", in: 148 },
  "RHEL 8.10": { what: "Maintenance support ends", in: 410 },
};
const OCP_MAINT_END: Record<string, number> = { "4.16": 19, "4.17": 132, "4.18": 260 };
const FIX_BY: Partial<Record<Severity, number>> = { critical: 15, important: 30 };
type Deadline = { id: string; at: number; what: string; detail: string; action: { label: string; href: string }; severity?: Severity; Icon: React.ComponentType<{ className?: string }> };

function deadlines(ws: string, now: number): Deadline[] {
  const e = estateMetrics(DATA, ws, FIXTURE_NOW);
  const out: Deadline[] = [];
  if (e.systems.length || e.clusters.length) {
    for (const c of SUBSCRIPTIONS.contracts.filter((x) => x.status !== "future"))
      out.push({ id: c.id, Icon: Wallet, at: FIXTURE_NOW + c.ends * DAY, what: c.ends < 0 ? "Subscription expired" : "Subscription expires", detail: c.name, action: { label: "Renew", href: "/subscriptions" } });
  }
  const byOs = new Map<string, number>();
  e.systems.forEach((s) => byOs.set(s.os, (byOs.get(s.os) ?? 0) + 1));
  for (const [os, n] of byOs) {
    const end = RHEL_PHASE_END[os];
    if (end) out.push({ id: `life-${os}`, Icon: Layers, at: FIXTURE_NOW + end.in * DAY, what: `${os} ${end.what.toLowerCase()}`, detail: `${plural(n, "system")} on this release`, action: { label: "View systems", href: "/rhel/inventory/systems" } });
  }
  for (const c of e.cves) {
    const days = FIX_BY[c.severity];
    if (!days) continue;
    const at = Date.parse(c.published) + days * DAY;
    if (at < now - 30 * DAY || at > now + 30 * DAY) continue;
    const hosts = c.rhelSystems[ws as keyof typeof c.rhelSystems]?.length ?? 0;
    out.push({ id: `cve-${c.id}`, Icon: Layers, at, severity: c.severity, what: `${c.id} fix deadline`, detail: `${c.severity[0].toUpperCase()}${c.severity.slice(1)} · ${hosts ? plural(hosts, "system") : "Clusters"} · CVSS ${c.cvss.toFixed(1)}`, action: { label: "Review", href: `/rhel/vulnerability/cves/${c.id}` } });
  }
  for (const c of e.behind) {
    const [a, b] = c.version.split(".");
    out.push({ id: `upg-${c.id}`, Icon: Layers, at: FIXTURE_NOW + (OCP_MAINT_END[`${a}.${b}`] ?? 60) * DAY, what: `${c.displayName} behind on upgrades`, detail: `Runs ${c.version}; ${a}.${b} maintenance ends`, action: { label: "Plan upgrade", href: `/openshift/clusters/${c.id}` } });
  }
  return out.sort((x, y) => x.at - y.at);
}

function Deadlines({ ws, now }: { ws: string; now: number }) {
  const rows = useMemo(() => deadlines(ws, now), [ws, now]);
  const overdue = rows.filter((r) => r.at < now).length;
  const { shown, more } = fit(rows, "m");
  return (
    <Widget w={2} h="m" title="Deadlines"
      subtitle={overdue ? `${plural(overdue, "item")} overdue, ${num(rows.length - overdue)} coming up` : `${plural(rows.length, "date")} coming up`}
      footer={more ? { label: `${num(more)} more dates`, href: wsHref(ws, "rhel") } : undefined}>
      {rows.length === 0 ? <p className="hcc-dash-empty">Nothing is due in the next month.</p> : (
        <Rows n={ROWS.m[more ? 1 : 0]}>
          {shown.map((d) => {
            const late = d.at < now;
            return (
              <li key={d.id}>
                <span className="hcc-dash-when">
                  <span className="hcc-dash-when-top" data-late={late || undefined}>{late ? "Overdue" : relTime(d.at, now)}</span>
                  <span className="hcc-dash-muted hcc-dash-xs">{exactDate(d.at, now)}</span>
                </span>
                {d.severity ? <SeverityIcon severity={d.severity} className="hcc-dash-ico" /> : <d.Icon className="hcc-dash-ico hcc-dash-muted" />}
                <span className="hcc-dash-two">
                  <span className="hcc-dash-strong hcc-dash-trunc" title={d.what}>{d.what}</span>
                  <span className="hcc-dash-muted hcc-dash-xs hcc-dash-trunc" title={d.detail}>{d.detail}</span>
                </span>
                <Button variant="tertiary" size="sm" component={Link as unknown as "a"} {...({ href: `/${ws}${d.action.href}` } as object)}>{d.action.label}</Button>
              </li>
            );
          })}
        </Rows>
      )}
    </Widget>
  );
}

function InboxWidget({ ws, now, inbox }: { ws: string; now: number; inbox: InboxItem[] }) {
  const open = inbox.filter((i) => i.state === "open");
  const { shown, more } = fit(open, "m");
  const critical = open.filter((i) => i.severity === "critical").length;
  const href = wsHref(ws, "inbox");
  return (
    <Widget w={2} h="m" title="Inbox" href={href}
      subtitle={open.length ? `${plural(open.length, "open item")}${critical ? `, ${critical} critical` : ""}` : "Nothing open"}
      link={{ label: "Open Inbox", href }} footer={more ? { label: `${num(more)} more in the Inbox`, href } : undefined}>
      {shown.length === 0 ? <p className="hcc-dash-empty">You are caught up. New items arrive here as the estate changes.</p> : (
        <Rows n={ROWS.m[more ? 1 : 0]}>
          {shown.map((it) => {
            const f = findingOf(it);
            const to = `/${ws}${it.action.href}`;
            return (
              <li key={it.id}>
                <SeverityIcon severity={it.severity} className="hcc-dash-ico" />
                <span className="hcc-dash-two">
                  <Link href={to} className="hcc-dash-link hcc-dash-strong hcc-dash-trunc" title={it.title}>{it.title}</Link>
                  <span className="hcc-dash-meta hcc-dash-xs hcc-dash-muted">
                    <span>{severityLabel(it.severity)}</span>
                    <span className="hcc-dash-trunc">· {short(it.service)}</span>
                    <span>· {relTime(it.updatedAt, now)}</span>
                  </span>
                </span>
                {f?.playbook ? <PlanFixButton size="sm" /> : (
                  <Button variant="tertiary" size="sm" component={Link as unknown as "a"} {...({ href: to } as object)}>{it.action.label.length > 18 ? "Review" : it.action.label}</Button>
                )}
              </li>
            );
          })}
        </Rows>
      )}
    </Widget>
  );
}

function Coverage({ label, covered, total, delta }: { label: string; covered: number; total: number; delta?: number }) {
  const pct = total ? Math.round((covered / total) * 100) : 100;
  return (
    <div className="hcc-dash-cov">
      <p className="hcc-dash-muted hcc-dash-xs">{label}</p>
      <KpiFigure value={`${pct}%`} chip={delta ? `${delta > 0 ? "+" : "−"}${Math.abs(delta)} ${Math.abs(delta) === 1 ? "pt" : "pts"} vs last week` : undefined}
        tone={delta && delta < 0 ? "warn" : "neutral"} line={`${num(covered)} of ${num(total)}`} />
      <KpiBar pct={pct} tone={pct >= 70 ? "brand" : "warning"} />
    </div>
  );
}

function ServiceCards({ ws }: { ws: string }) {
  const e = useMemo(() => estateMetrics(DATA, ws, FIXTURE_NOW), [ws]);
  const n = e.clusters.length;
  return (
    <>
      <Widget wid="rhel" w={1} h="m" title="RHEL" href={`/${ws}/rhel`} subtitle={plural(e.systems.length, "system")} link={{ label: "Open", href: `/${ws}/rhel` }}>
        <Coverage label={CHECKING_IN_LABEL} covered={e.checkedIn} total={e.systems.length} delta={TREND_PTS.checkin} />
        <MetricList items={[
          { label: "At risk", tone: e.atRisk ? "warn" : "neutral", value: num(e.atRisk), href: `/${ws}/rhel/advisor/recommendations` },
          { label: NO_CHECKIN_LABEL, tone: e.stale.length ? "warn" : "neutral", value: num(e.stale.length), href: `/${ws}/rhel/inventory/systems` },
          { label: "Past full support", value: num(e.rhelHosts - e.supported), href: `/${ws}/rhel/inventory/systems` },
        ]} />
      </Widget>
      <Widget wid="openshift" w={1} h="m" title="OpenShift" href={`/${ws}/openshift/clusters`} subtitle={plural(n, "cluster")} link={{ label: "Open", href: `/${ws}/openshift/clusters` }}>
        <Coverage label="Up to date, newest z-stream" covered={n - e.behind.length} total={n} delta={TREND_PTS.upgrades} />
        <MetricList items={[
          { label: "Degraded", note: e.health.degraded ? "act now" : undefined, tone: e.health.degraded ? "danger" : "neutral", value: num(e.health.degraded), href: `/${ws}/openshift/clusters` },
          { label: "With warnings", tone: e.health.warning ? "warn" : "neutral", value: num(e.health.warning), href: `/${ws}/openshift/clusters` },
          { label: "Behind on upgrades", value: num(e.behind.length), href: `/${ws}/openshift/clusters` },
        ]} />
      </Widget>
      <Widget wid="ansible" w={1} h="m" title="Ansible" href={`/${ws}/ansible/analytics/job-explorer`} subtitle="Automation runs" link={{ label: "Open", href: `/${ws}/ansible/analytics/job-explorer` }}>
        <Coverage label="Job success rate, finished runs" covered={e.jobsAll.successful} total={e.jobsAll.finished} delta={TREND_PTS.jobs} />
        <MetricList items={[
          { label: "Failed, last 24 h", value: num(e.jobsDay.failed), href: `/${ws}/ansible/analytics/job-explorer?status=failed` },
          { label: "Runs, last 24 h", value: num(e.jobsDay.runs), href: `/${ws}/ansible/analytics/job-explorer` },
          { label: "Failed, all runs", value: num(e.jobsAll.failed), href: `/${ws}/ansible/analytics/job-explorer?status=failed` },
        ]} />
      </Widget>
    </>
  );
}

const TASKS = [
  { label: "Register systems", href: "/rhel/get-started", Icon: Server },
  { label: "Download RHEL", href: "/image-builder", Icon: Layers },
  { label: "Manage subscriptions", href: "/subscriptions", Icon: Wallet },
];

function JumpBackIn({ ws, now }: { ws: string; now: number }) {
  const recents = useRecents(ws).slice(0, 2);
  return (
    <Widget w={1} h="m" title="Jump back in" subtitle="Tasks and recents">
      <div className="hcc-dash-jump">
        <button type="button" className="hcc-dash-search" onClick={() => openShell("command-center")}>
          <Search aria-hidden />
          <span className="hcc-dash-trunc">Search the console</span>
          <span className="hcc-dash-keys" aria-hidden><kbd>Ctrl</kbd>+<kbd>K</kbd></span>
        </button>
        <section aria-label="Usual tasks">
          <p className="hcc-dash-eyebrow">Usual tasks</p>
          <ul className="hcc-dash-links">
            {TASKS.map((t) => <li key={t.label}><Link href={`/${ws}${t.href}`}><t.Icon aria-hidden /><span className="hcc-dash-trunc">{t.label}</span></Link></li>)}
          </ul>
        </section>
        {recents.length > 0 && (
          <section aria-label="Recently visited">
            <p className="hcc-dash-eyebrow">Recently visited</p>
            <ul className="hcc-dash-links">
              {recents.map((r) => (
                <li key={r.href}>
                  <Link href={r.href}>
                    {r.service ? <ServiceLogo service={SERVICE_BY_ID[r.service]} /> : <History aria-hidden />}
                    <span className="hcc-dash-trunc" title={r.title}>{r.title}</span>
                    <span className="hcc-dash-muted hcc-dash-xs">{relTime(Math.min(r.at, now), now)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Widget>
  );
}

function Events({ ws, now, since }: { ws: string; now: number; since: number }) {
  const all = useMemo(() => NOTIFICATIONS.filter((n) => n.workspace === ws).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)), [ws]);
  const unread = (n: (typeof all)[number]) => Date.parse(n.at) > since;
  const { shown, more } = fit(all, "m");
  const count = all.filter(unread).length;
  const openBell = () => { window.location.href = withBase(`${wsHref(ws, "inbox")}?tab=activity`); };
  return (
    <Widget w={2} h="m" title="Events" subtitle={count ? `${num(count)} new since your last visit` : "Latest notifications"}
      link={{ label: "View all", href: `${wsHref(ws, "inbox")}?tab=activity` }} footer={more ? { label: `${num(more)} more events`, onClick: openBell } : undefined}>
      {shown.length === 0 ? <p className="hcc-dash-empty">No events yet.</p> : (
        <Rows n={ROWS.m[more ? 1 : 0]}>
          {shown.map((n) => (
            <li key={n.id}>
              <Link href={`/${ws}${n.href}`} className="hcc-dash-ev">
                <SeverityIcon severity={n.severity} className="hcc-dash-ico" />
                <span className="hcc-dash-two">
                  <span className="hcc-dash-trunc hcc-dash-ev-title" data-unread={unread(n) || undefined}>{n.title}</span>
                  <span className="hcc-dash-muted hcc-dash-xs">{short(n.service)} · {relTime(n.at, now)}</span>
                </span>
                {unread(n) && <Lbl tone="new">New</Lbl>}
              </Link>
            </li>
          ))}
        </Rows>
      )}
    </Widget>
  );
}

function Subscriptions({ ws, now }: { ws: string; now: number }) {
  const tiles = [
    { label: "Active", value: SUBSCRIPTIONS.active, Icon: CircleCheck, tone: "ok" },
    { label: "Expiring soon", value: SUBSCRIPTIONS.expiringSoon, Icon: Hourglass, tone: "warn" },
    { label: "Expired", value: SUBSCRIPTIONS.expired, Icon: WarningTriangleSolid, tone: "due" },
    { label: "Future dated", value: SUBSCRIPTIONS.future, Icon: CalendarCheck, tone: "muted" },
  ];
  const soon = SUBSCRIPTIONS.contracts.filter((c) => c.status !== "future").sort((a, b) => a.ends - b.ends);
  return (
    <Widget w={2} h="m" title="Subscriptions" href={`/${ws}/subscriptions`} subtitle="Contracts for this organization" link={{ label: "Manage", href: `/${ws}/subscriptions` }}>
      <dl className="hcc-dash-subtiles">
        {tiles.map((t) => (
          <div key={t.label}>
            <dt><t.Icon aria-hidden data-tone={t.tone} />{t.label}</dt>
            <dd>{num(t.value)}</dd>
          </div>
        ))}
      </dl>
      <ul className="hcc-dash-contracts">
        {soon.map((c) => {
          const at = now + c.ends * DAY;
          return (
            <li key={c.id}>
              <span className="hcc-dash-trunc" title={c.name}>{c.name}</span>
              <span className="hcc-dash-xs hcc-dash-ends" data-tone={c.ends < 0 ? "due" : c.ends <= 30 ? "warn" : undefined}>{c.ends < 0 ? `Expired ${exactDate(at, now)}` : `Ends ${exactDate(at, now)}`}</span>
            </li>
          );
        })}
      </ul>
    </Widget>
  );
}

function Explore({ ws }: { ws: string }) {
  const g = useGuideProgress(ws, CONSOLE_GUIDE);
  const next = g.steps.filter((s) => !s.done).slice(0, 3);
  if (!next.length) return null;
  return (
    <Widget w={4} h="s" title="Explore capabilities" href={wsHref(ws, "get-started")} subtitle={`Get started: ${g.done} of ${g.total} steps done`} link={{ label: "Get started", href: wsHref(ws, "get-started") }}>
      <ul className="hcc-dash-explore">
        {next.map(({ step }) => (
          <li key={step.id}>
            <span className="hcc-dash-strong hcc-dash-trunc" title={step.title}>{step.title}</span>
            <span className="hcc-dash-muted hcc-dash-xs hcc-dash-clamp2">{step.body}</span>
            <Link href={`/${ws}${step.action.href}`} className="hcc-dash-xs hcc-dash-go">{step.action.label} · {step.minutes} min</Link>
          </li>
        ))}
      </ul>
    </Widget>
  );
}

function Section({ id, name, children, onDropEnd }: { id: string; name: string; children: React.ReactNode; onDropEnd?: (e: React.DragEvent) => void }) {
  const [open, setOpen] = useState(true);
  const listId = `dash-section-${id}`;
  return (
    <section aria-labelledby={`${listId}-title`} className="hcc-dash-section">
      <h2 id={`${listId}-title`} className="hcc-dash-sec-head">
        <button type="button" aria-expanded={open} aria-controls={listId} onClick={() => setOpen((o) => !o)} className="hcc-dash-sec-btn">
          <ChevronDown aria-hidden className="hcc-dash-chev" data-shut={!open || undefined} />
          <span>{name}</span>
        </button>
        <span aria-hidden className="hcc-dash-rule" />
      </h2>
      {open && <div className="hcc-dash-wrap"><ul id={listId} aria-label={`${name} cards`} className="hcc-dash-grid" onDragOver={onDropEnd ? (e) => e.preventDefault() : undefined} onDrop={onDropEnd}>{children}</ul></div>}
    </section>
  );
}

export function HomeOverview({ ws, readOnly }: { ws: string; readOnly?: boolean }) {
  const now = useNow();
  const away = useAwaySince(ws);
  const since = sinceLastVisit(away);
  const weeks = Math.max(1, Math.round((now - since) / WEEK));
  const inbox = useInbox(ws);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const notHere = (what: string) => toast({ title: `${what} isn't in the PatternFly copy yet` });
  const saved = useDash();
  const edit = useDashDraft(saved);
  const [dragging, setDragging] = useState<string | null>(null);
  const layout = edit.draft;
  const order = layout.sections.flatMap((s) => s.widgets);
  const save = () => { saveDash({ ...edit.draft, name: edit.draft.name.trim() }); edit.stop(); toast({ title: "Dashboard saved", body: edit.draft.name.trim() }); };
  const draw = (id: string): React.ReactNode => {
    switch (id) {
      case "insights": return <Insights ws={ws} inbox={inbox} />;
      case "changed": return <WhatChanged ws={ws} since={since} />;
      case "deadlines": return <Deadlines ws={ws} now={now} />;
      case "inbox": return <InboxWidget ws={ws} now={now} inbox={inbox} />;
      case "rhel": case "openshift": case "ansible": return <ServiceCards ws={ws} />;
      case "jump": return <JumpBackIn ws={ws} now={now} />;
      case "events": return <Events ws={ws} now={now} since={since} />;
      case "subscriptions": return <Subscriptions ws={ws} now={now} />;
      case "explore": return <Explore ws={ws} />;
      default: return null;
    }
  };
  const slots = (ids: string[], draft: DashDraft | null) => ids.map((id) => (
    <SlotCtx.Provider key={id} value={{ id, edit: draft, first: order[0] === id, last: order[order.length - 1] === id }}>{draw(id)}</SlotCtx.Provider>
  ));
  const dropEnd = (section: string) => (e: React.DragEvent) => { if (e.defaultPrevented || !dragging) return; e.preventDefault(); edit.drop(dragging, { section }); setDragging(null); };
  const draft = edit.on ? edit : null;
  const empty = draft ? <li className="hcc-dash-cell hcc-dash-dropzone" data-w={4} data-h="s">Drop a widget here</li> : null;
  return (
    <DragCtx.Provider value={{ dragging, set: setDragging }}>
    <div className="hcc-dash" data-customizing={edit.on || undefined}>
      <header className="hcc-dash-head">
        {edit.on ? <CustomizeBar edit={edit} saved={saved} onSave={save} /> : (
        <div className="hcc-dash-bar">
          <Dropdown isOpen={switchOpen} onOpenChange={setSwitchOpen} popperProps={{ appendTo: () => document.body }}
            toggle={(ref) => (
              <Button ref={ref} variant="tertiary" size="sm" className="hcc-dash-switch" aria-expanded={switchOpen} onClick={() => setSwitchOpen((o) => !o)}
                aria-label={`Dashboard: ${saved.name}. Switch dashboard`} icon={em(DashboardIcon)} iconPosition="start">
                {saved.name} {em(ChevronsUpDown)}
              </Button>
            )}>
            <DropdownList>
              <DropdownItem isSelected description={saved.name === "Catch-up" ? "Default" : "Yours"} onClick={() => setSwitchOpen(false)}>{saved.name}</DropdownItem>
              <DropdownItem onClick={() => { setSwitchOpen(false); notHere("Daily"); }}>Daily</DropdownItem>
            </DropdownList>
          </Dropdown>
          <span className="hcc-dash-bar-end">
            <Button variant="tertiary" size="sm" icon={<ThLargeIcon />} isAriaDisabled={readOnly} onClick={readOnly ? undefined : edit.start}>Customize</Button>
            <Dropdown isOpen={moreOpen} onOpenChange={setMoreOpen} popperProps={{ appendTo: () => document.body, position: "end" }}
              toggle={(ref) => <Button ref={ref} variant="tertiary" size="sm" className="hcc-iconbtn" icon={<EllipsisHIcon />} aria-label="Dashboard actions" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)} />}>
              <DropdownList>
                <DropdownItem isAriaDisabled={readOnly} onClick={() => { setMoreOpen(false); if (!readOnly) edit.start(); }}>Add widgets…</DropdownItem>
                <DropdownItem onClick={() => { setMoreOpen(false); notHere("Duplicate"); }}>Duplicate</DropdownItem>
                <DropdownItem onClick={() => { setMoreOpen(false); notHere("Share"); }}>Share…</DropdownItem>
              </DropdownList>
            </Dropdown>
            <Button variant="primary" size="sm" component={Link as unknown as "a"} {...({ href: wsHref(ws, "inbox") } as object)}>Open Inbox</Button>
          </span>
        </div>
        )}
        <div className="hcc-dash-titles">
          {edit.on && <p className="hcc-dash-customizing">Customizing</p>}
          <h1 id="page-title" tabIndex={-1} className="hcc-dash-h1" suppressHydrationWarning>
            Since your last visit on {LONG.format(since)} ({weeks === 1 ? "1 week" : `${weeks} weeks`} ago)
          </h1>
          <p className="hcc-dash-muted hcc-dash-trunc">{edit.on ? "Drag a widget onto another to move it, or use its arrows. Nothing changes until you save." : "What changed, what is due and what needs you."}</p>
        </div>
      </header>

      <div className="hcc-dash-sections">
        {layout.sections.map((sec) => {
          if (sec.widgets.length === 0 && !draft) return null;
          const cells = sec.widgets.length ? slots(sec.widgets, draft) : empty;
          return sec.name === null ? (
            <div key={sec.id} className="hcc-dash-wrap">
              <ul aria-label={`${layout.name} widgets`} className="hcc-dash-grid" onDragOver={draft ? (e) => e.preventDefault() : undefined} onDrop={draft ? dropEnd(sec.id) : undefined}>{cells}</ul>
            </div>
          ) : (
            <Section key={sec.id} id={sec.id} name={sec.name} onDropEnd={draft ? dropEnd(sec.id) : undefined}>{cells}</Section>
          );
        })}
      </div>
    </div>
    </DragCtx.Provider>
  );
}
