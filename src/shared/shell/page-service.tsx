"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@patternfly/react-core";
import { HealthIcon, SeverityBadge, SeverityIcon, severityLabel } from "@a/components/app/status";
import { ServiceLogo } from "@a/components/app/service-logo";
import { estate } from "@a/data/seed/console";
import { CVES, FINDINGS, clustersIn, jobsIn, systemsIn } from "@a/data/seed/records";
import type { Cluster, Finding, JobRun, Service } from "@a/data/types";
import { num, plural, relTime } from "@a/lib/format";
import { AppTile, BannerCard } from "@shared/kit/Banner";
import { shapeFor, type BannerHue } from "@shared/kit/banner-util";
import { BarList, Card, CardLink, CardTile, CoverageCard, Kpi, KitTable, KpiRow, numCell } from "@shared/kit/kit";
import { Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import { ArrowDown, ArrowUp, BookOpen, Bug, CircleCheck, History, Play, Server, ShieldAlert, TriangleAlert, XmarkCircle } from "@shared/icons";
import { lastWeekPct, sortRecommendations, STALE_DAYS } from "@shared/metrics";
import { Lbl } from "@shared/pf/Lbl";
import { ExternalLinkAltIcon } from "@shared/pf/pf-icons";
import { durationText } from "@shared/service/format";
import { Cell2, Clip, idCls, linkCls } from "@shared/service/table";
import { docsFor, quickLinks } from "@shared/service/quick-links";
import { serviceHref, type Resolved } from "./model";
import { ButtonLink, PageFrame } from "./page-frame";

type R = Resolved & { service: Service };
const SEVS = ["critical", "important", "moderate", "low"] as const;
const SEV_RANK = { critical: 0, important: 1, moderate: 2, low: 3 } as const;
const SETUP_HUE: Record<string, BannerHue> = { Platforms: "blue", Automation: "teal", Security: "green", Management: "yellow", "Identity & settings": "gray" };

function Overview({ title, meta, kpis, attention, side, links, empty }: {
  title: string; meta: string; kpis?: React.ReactNode; side?: React.ReactNode; empty?: React.ReactNode;
  attention?: { title: string; subtitle?: React.ReactNode; count?: number; all?: { href: string; label: string }; id: string; children: React.ReactNode };
  links: { href: string; label: string; description: string }[];
}) {
  const list = attention && (
    <Card flush title={attention.title} count={attention.count} subtitle={attention.subtitle} id={attention.id} action={attention.all && <CardLink href={attention.all.href}>{attention.all.label}</CardLink>}>
      {attention.children}
    </Card>
  );
  return (
    <PageFrame service header={{ title, summary: meta }}>
      <div className="hcc-svo">
        {empty ?? (
          <>
            {kpis && <KpiRow>{kpis}</KpiRow>}
            {list && (side ? <div className="hcc-svo-grid"><div className="hcc-svo-col">{list}</div><div className="hcc-svo-col">{side}</div></div> : list)}
          </>
        )}
        {links.length > 0 && (
          <section aria-labelledby="quick-links" className="hcc-svo-links">
            <h2 id="quick-links" className="hcc-svo-h2">Quick links</h2>
            <div className="hcc-svo-tiles">
              {links.map((l) => <CardTile key={l.href} href={l.href} title={l.label} description={l.description} />)}
            </div>
          </section>
        )}
      </div>
    </PageFrame>
  );
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="pf-v6-c-empty-state pf-m-sm">
      <div className="pf-v6-c-empty-state__content">
        <h2 className="pf-v6-c-empty-state__title-text">{title}</h2>
        <div className="pf-v6-c-empty-state__body">{body}</div>
      </div>
    </div>
  );
}

type SortKey<T> = (row: T) => string | number;
function useSorted<T>(rows: T[], keys: Record<string, SortKey<T>>) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const get = keys[sort.key];
    return [...rows].sort((a, b) => { const x = get(a), y = get(b); return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir; });
  }, [rows, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const th = (key: string, label: string, numeric = false) => {
    const on = sort?.key === key ? sort.dir : 0;
    return (
      <Th key={key} className={numeric ? numCell : undefined} modifier={numeric ? "fitContent" : undefined} aria-sort={on === 1 ? "ascending" : on === -1 ? "descending" : undefined}>
        <button type="button" className="hcc-sort" data-num={numeric || undefined} title={`Sort by ${label.toLowerCase()}`}
          onClick={() => setSort(on === 0 ? { key, dir: 1 } : on === 1 ? { key, dir: -1 } : null)}>
          {label}<span className="hcc-sort-ico" aria-hidden>{on === 1 ? <ArrowUp /> : on === -1 ? <ArrowDown /> : null}</span>
        </button>
      </Th>
    );
  };
  return { rows: sorted, th };
}

const SORT_SEV: Record<string, number> = { low: 0, moderate: 1, important: 2, critical: 3 };

function RecTable({ ws, recs }: { ws: string; recs: Finding[] }) {
  const s = useSorted(recs, { recommendation: (f) => f.title, severity: (f) => SORT_SEV[f.severity] ?? 0, systems: (f) => f.affectedSystemIds.length, updated: (f) => Date.parse(f.updatedAt) });
  return (
    <KitTable label="Top recommendations">
      <Thead>
        <Tr>
          {s.th("recommendation", "Recommendation")}
          {s.th("severity", "Severity")}
          {s.th("systems", "Systems", true)}
          {s.th("updated", "Updated", true)}
        </Tr>
      </Thead>
      <Tbody>
        {s.rows.map((f) => (
          <Tr key={f.id}>
            <Td dataLabel="Recommendation">
              <Cell2 detail={f.category}>
                <Link href={serviceHref(ws, "rhel", `advisor/recommendations/${f.id}`)} className={linkCls}><Clip lines={2}>{f.title}</Clip></Link>
              </Cell2>
            </Td>
            <Td dataLabel="Severity"><SeverityBadge severity={f.severity} /></Td>
            <Td dataLabel="Systems" className={`${numCell} pf-v6-u-text-nowrap`}>
              {num(f.affectedSystemIds.length)}
              {f.newlyAffectedSystemIds.length > 0 && <Lbl tone="new" className="pf-v6-u-ml-sm">{`${num(f.newlyAffectedSystemIds.length)} new`}</Lbl>}
            </Td>
            <Td dataLabel="Updated" className={`${numCell} pf-v6-u-text-nowrap pf-v6-u-text-color-subtle`}>{relTime(f.updatedAt)}</Td>
          </Tr>
        ))}
      </Tbody>
    </KitTable>
  );
}

function RhelOverview({ r }: { r: R }) {
  const ws = r.ws;
  const sys = systemsIn(ws);
  const recs = sortRecommendations(FINDINGS.filter((f) => f.workspace === ws && f.service === "rhel"));
  const cves = CVES.filter((c) => (c.rhelSystems as Record<string, string[] | undefined>)[ws]?.length);
  const newly = recs.reduce((n, f) => n + f.newlyAffectedSystemIds.length, 0);
  const important = recs.filter((x) => x.severity === "important").length;
  const checking = estate(ws).checkedIn;
  return (
    <Overview
      title="Red Hat Enterprise Linux"
      meta={`${plural(sys.length, "system")} reporting in ${r.wsName}`}
      empty={sys.length === 0 ? <Empty title="No RHEL systems in this workspace" body="Register systems with rhc connect, then assign them to this workspace in Inventory." /> : undefined}
      kpis={
        <>
          <Kpi href={serviceHref(ws, "rhel", "advisor/recommendations?severity=important")} icon={TriangleAlert} label="Important recommendations" value={important} delta={important ? `${Math.round((important / Math.max(1, recs.length)) * 100)}% of ${recs.length}` : undefined} deltaTone="warn" hint="Important recommendations" />
          <Kpi href={serviceHref(ws, "rhel", "advisor/recommendations")} icon={History} label="Newly affected systems" value={newly} delta={newly ? "Since yesterday" : undefined} deltaTone="neutral" hint="All recommendations" />
          <Kpi href={serviceHref(ws, "rhel", "vulnerability/cves")} icon={Bug} label="CVEs with exposure" value={cves.length} hint="All CVEs" />
          <Kpi href={serviceHref(ws, "rhel", "inventory/systems")} icon={Server} label="Systems" value={sys.length} bar={(checking / Math.max(1, sys.length)) * 100} line={`${num(checking)} of ${num(sys.length)} checked in, last ${STALE_DAYS} days`} hint="All systems" />
        </>
      }
      attention={{
        title: "Top recommendations",
        count: recs.length,
        subtitle: "Sorted by severity, then by systems affected",
        id: "top-recs",
        all: { href: serviceHref(ws, "rhel", "advisor/recommendations"), label: "View all" },
        children: <RecTable ws={ws} recs={recs.slice(0, 5)} />,
      }}
      side={
        <Card title="Recommendations by severity" subtitle={plural(recs.length, "open recommendation")} id="rec-sev">
          <BarList
            total={recs.length}
            items={SEVS.map((s) => ({
              label: severityLabel(s),
              icon: <SeverityIcon severity={s} />,
              tone: s,
              value: recs.filter((x) => x.severity === s).length,
              href: serviceHref(ws, "rhel", `advisor/recommendations?severity=${s}`),
            }))}
          />
        </Card>
      }
      links={quickLinks(ws, r.service, ["inventory/systems", "advisor/recommendations", "vulnerability/cves", "remediations", "content/advisories", "get-started"])}
    />
  );
}

const HEALTH_TEXT = { healthy: "pf-v6-u-text-color-status-success", warning: "pf-v6-u-text-color-status-warning", degraded: "pf-v6-u-text-color-status-danger", unknown: "pf-v6-u-text-color-subtle" } as const;
const HEALTH_LABEL = { healthy: "Healthy", warning: "Warning", degraded: "Degraded", unknown: "Unknown" } as const;

function OpenShiftOverview({ r }: { r: R }) {
  const ws = r.ws;
  const cl = clustersIn(ws);
  const warn = cl.filter((c) => c.health === "warning").length;
  const degraded = cl.filter((c) => c.health === "degraded").length;
  const cves = CVES.filter((c) => (c.clusters as Record<string, string[] | undefined>)[ws]?.length);
  const worst = cves.filter((c) => c.severity === "critical" || c.severity === "important").length;
  const RANK = { degraded: 0, warning: 1, unknown: 2, healthy: 3 } as const;
  const look = cl.filter((c) => c.health !== "healthy").sort((a, b) => RANK[a.health] - RANK[b.health] || a.displayName.localeCompare(b.displayName));
  const top = useMemo(() => look.slice(0, 5), [ws]); // eslint-disable-line react-hooks/exhaustive-deps
  const sorted = useSorted(top, { name: (c) => c.displayName, health: (c) => RANK[c.health], nodes: (c) => c.nodes.length, updated: (c) => Date.parse(c.updatedAt) });
  return (
    <Overview
      title="OpenShift"
      meta={`${plural(cl.length, "cluster")} in ${r.wsName}`}
      empty={cl.length === 0 ? <Empty title="No clusters in this workspace" body="Register an existing cluster or create a managed one to see it here." /> : undefined}
      kpis={
        <>
          <Kpi href={serviceHref(ws, "openshift", "clusters?health=degraded")} icon={ShieldAlert} label="Degraded clusters" value={degraded} hint="Degraded clusters" />
          <Kpi href={serviceHref(ws, "openshift", "clusters?health=warning")} icon={TriangleAlert} label="Clusters with warnings" value={warn} hint="Clusters with warnings" />
          <Kpi href={serviceHref(ws, "openshift", "vulnerability/cves")} icon={Bug} label="CVEs with exposure" value={cves.length} delta={worst ? `${num(worst)} critical or important` : undefined} deltaTone="warn" hint="All CVEs" />
          <Kpi href={serviceHref(ws, "openshift", "clusters")} icon={Server} label="Clusters" value={cl.length} line={`${num(cl.reduce((n, c) => n + c.nodes.length, 0))} nodes in all`} hint="All clusters" />
        </>
      }
      attention={{
        title: "Clusters that need a look",
        count: look.length,
        subtitle: look.length ? "Degraded first, then warnings and clusters with no telemetry" : "Every cluster is healthy",
        id: "ocp-look",
        all: { href: serviceHref(ws, "openshift", "clusters"), label: "View all" },
        children: look.length === 0 ? (
          <p className="hcc-flush-inset pf-v6-u-py-lg pf-v6-u-text-color-subtle">Nothing needs a look right now.</p>
        ) : (
          <KitTable label="Clusters that need a look">
            <Thead>
              <Tr>
                {sorted.th("name", "Name")}
                {sorted.th("health", "Health")}
                {sorted.th("nodes", "Nodes", true)}
                {sorted.th("updated", "Updated", true)}
              </Tr>
            </Thead>
            <Tbody>
              {sorted.rows.map((c: Cluster) => (
                <Tr key={c.id}>
                  <Td dataLabel="Name">
                    <Cell2 detail={<>{c.type} {c.version}</>}>
                      <Link href={serviceHref(ws, "openshift", `clusters/${c.id}`)} className={`${linkCls} ${idCls}`}><Clip>{c.displayName}</Clip></Link>
                    </Cell2>
                  </Td>
                  <Td dataLabel="Health">
                    <Cell2 detail={c.healthReason ? <span className="hcc-svo-reason" title={c.healthReason}>{c.healthReason}</span> : undefined}>
                      <span className={`hcc-svo-health ${HEALTH_TEXT[c.health]}`}><HealthIcon health={c.health} />{HEALTH_LABEL[c.health]}</span>
                    </Cell2>
                  </Td>
                  <Td dataLabel="Nodes" className={numCell}>{num(c.nodes.length)}</Td>
                  <Td dataLabel="Updated" className={`${numCell} pf-v6-u-text-nowrap pf-v6-u-text-color-subtle`}>{relTime(c.updatedAt)}</Td>
                </Tr>
              ))}
            </Tbody>
          </KitTable>
        ),
      }}
      links={quickLinks(ws, r.service, ["clusters", "vulnerability/cves", "releases", "advisor/recommendations", "subscriptions", "get-started"])}
    />
  );
}

type JobRow = JobRun & { href: string };

function JobsTable({ rows }: { rows: JobRow[] }) {
  const s = useSorted(rows, { job: (j) => j.template, status: (j) => j.status, started: (j) => Date.parse(j.startedAt), duration: (j) => j.durationSec ?? 0 });
  return (
    <KitTable label="Job runs">
      <Thead>
        <Tr>
          {s.th("job", "Job")}
          {s.th("status", "Status")}
          {s.th("started", "Started", true)}
          {s.th("duration", "Duration", true)}
        </Tr>
      </Thead>
      <Tbody>
        {s.rows.map((j) => (
          <Tr key={j.id}>
            <Td dataLabel="Job">
              <Cell2 detail={<><span className="pf-v6-u-font-family-monospace">#{j.number}</span> · {j.inventory}</>}>
                <Link className={linkCls} href={j.href}><Clip>{j.template}</Clip></Link>
              </Cell2>
            </Td>
            <Td dataLabel="Status">
              {j.status === "failed"
                ? <Lbl tone="neutral" icon={<XmarkCircle aria-hidden />}>Failed</Lbl>
                : <Lbl tone={j.status === "running" ? "info" : "success"}>{j.status === "running" ? "Running" : "Successful"}</Lbl>}
            </Td>
            <Td dataLabel="Started" className={`${numCell} pf-v6-u-text-nowrap pf-v6-u-text-color-subtle`}>{relTime(j.startedAt)}</Td>
            <Td dataLabel="Duration" className={`${numCell} pf-v6-u-text-nowrap`}>{durationText(j.durationSec)}</Td>
          </Tr>
        ))}
      </Tbody>
    </KitTable>
  );
}

function AnsibleOverview({ r }: { r: R }) {
  const ws = r.ws;
  const jobs = jobsIn(ws);
  const { jobsAll, jobsDay } = estate(ws);
  const { failed, running, successful: ok, finished } = jobsAll;
  const newest = [...jobs].sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  const failedRuns = newest.filter((j) => j.status === "failed");
  const list = (failedRuns.length ? failedRuns : newest).slice(0, 5).map((j) => ({ ...j, href: serviceHref(ws, "ansible", `analytics/job-explorer/${j.id}`) }));
  return (
    <Overview
      title="Ansible Automation Platform"
      meta={`${plural(jobsDay.runs, "job run")} in the last 24 hours, ${num(jobsAll.runs)} in all`}
      kpis={
        <>
          <CoverageCard
            href={serviceHref(ws, "ansible", "analytics/job-explorer")}
            icon={CircleCheck}
            title="Job success rate"
            subtitle="Ansible · finished runs"
            info="Finished automation runs that succeeded. Running jobs are left out."
            covered={ok}
            total={finished}
            prev={jobsAll.successPct !== null ? lastWeekPct(jobsAll.successPct, "jobs") : undefined}
            foot={`${num(failed)} failed`}
            footTone={failed ? "danger" : "neutral"}
            footHref={serviceHref(ws, "ansible", "analytics/job-explorer?status=failed")}
          />
          <Kpi href={serviceHref(ws, "ansible", "analytics/job-explorer?status=running")} icon={Play} label="Running now" sub="Ansible · job runs" value={num(running)} hint="Running jobs" />
        </>
      }
      attention={jobs.length > 0 ? {
        title: failedRuns.length ? "Failed runs" : "Latest runs",
        count: failedRuns.length ? failedRuns.length : jobs.length,
        subtitle: failedRuns.length ? "Newest first" : "Newest first, of every run",
        id: "aap-runs",
        all: { href: serviceHref(ws, "ansible", failedRuns.length ? "analytics/job-explorer?status=failed" : "analytics/job-explorer"), label: "View all" },
        children: <JobsTable rows={list} />,
      } : undefined}
      links={quickLinks(ws, r.service, ["analytics/job-explorer", "analytics/reports", "analytics/savings", "hub/collections", "get-started"])}
    />
  );
}

function NotSetUp({ r }: { r: R }) {
  const s = r.service;
  const docs = docsFor(s);
  return (
    <PageFrame service header={{ title: s.name, summary: s.description }}>
      <div className="hcc-svo">
        <BannerCard
          layout="feature"
          hue={SETUP_HUE[s.category] ?? "gray"}
          shape={shapeFor(s.id)}
          headingLevel={2}
          art={<AppTile size="lg"><ServiceLogo service={s} /></AppTile>}
          eyebrow={`${s.category} · not set up in ${r.wsName}`}
          title={`Set up ${s.shortName}`}
          text={`${s.description} The setup guide walks through it step by step.`}
          actions={<ButtonLink variant="primary" size="sm" href={serviceHref(r.ws, s.id, "get-started")}>See the setup steps</ButtonLink>}
        />
        <BannerCard
          layout="row"
          hue="gray"
          shape={1}
          headingLevel={2}
          art={<AppTile><BookOpen /></AppTile>}
          title={`Read about ${s.shortName} first`}
          text="What it does, what it needs and what it costs, in Red Hat's documentation."
          actions={
            <Button variant="tertiary" size="sm" component="a" href={docs.href} target="_blank" rel="noreferrer" icon={<ExternalLinkAltIcon aria-hidden />} iconPosition="end">
              Open the documentation<span className="pf-v6-screen-reader"> (opens in a new tab)</span>
            </Button>
          }
        />
      </div>
    </PageFrame>
  );
}

export function ServiceOverview({ r }: { r: R }) {
  const s = r.service;
  if (!s.built) return <NotSetUp r={r} />;
  if (s.id === "rhel") return <RhelOverview r={r} />;
  if (s.id === "openshift") return <OpenShiftOverview r={r} />;
  if (s.id === "ansible") return <AnsibleOverview r={r} />;

  return <Overview title={s.name} meta={s.description} links={quickLinks(r.ws, s)} />;
}
