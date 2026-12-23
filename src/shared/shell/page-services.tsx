"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, EmptyState, EmptyStateActions, EmptyStateBody, EmptyStateFooter, SearchInput, ToggleGroup, ToggleGroupItem } from "@patternfly/react-core";
import { ServiceLogo } from "@a/components/app/service-logo";
import { SeverityIcon } from "@a/components/app/status";
import { FIXTURE_NOW } from "@a/data/seed/clock";
import { estate, INTEGRATIONS, SUBSCRIPTIONS } from "@a/data/seed/console";
import { CLUSTERS, JOBS, systemsIn } from "@a/data/seed/records";
import { CATEGORY_ORDER, SERVICES, WORKSPACES } from "@a/data/seed/services";
import { focusAfterNav, toggleFavorite, useFavorites } from "@a/data/stores";
import type { Service } from "@a/data/types";
import { relTime } from "@a/lib/format";
import { Bars, Facts, Figure, SegBar, ServiceCard, serviceCardStyles as sc, type ServiceHue } from "@shared/kit/ServiceCard";
import { NO_CHECKIN_LABEL } from "@shared/metrics";
import { Button as KitButton } from "@shared/ui/button";
import { OutlinedStarIcon, SearchIcon, StarIcon } from "@shared/pf/pf-icons";
import { serviceHref, type Resolved } from "./model";
import { PageFrame } from "./page-frame";

const CARD_NAME: Record<string, string> = { ansible: "Ansible", acs: "Advanced Cluster Security", subscriptions: "Subscriptions", iam: "Identity and access", "console-settings": "Settings" };

const CARD_LINE: Record<string, string> = {
  rhel: "Inventory, recommendations, vulnerabilities, compliance and patching.",
  openshift: "Register, upgrade and inspect clusters across clouds.",
  acs: "Vulnerabilities, policy and runtime detection for Kubernetes.",
  iam: "Users, groups, roles and service accounts.",
};

const LEAD = new Set(["rhel", "openshift", "ansible"]);
const GROUP_TONE: Record<string, ServiceHue> = { Platforms: "blue", Automation: "teal", Security: "green", Management: "yellow", "Identity & settings": "gray" };
const DAY = 86_400_000;
const fmt = (n: number) => n.toLocaleString("en-US");
const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

type View = "all" | "used" | "new" | "starred";
type Live = { figure: React.ReactNode; visual?: React.ReactNode; facts?: React.ReactNode };

function useLive(ws: string): Record<string, Live> {
  return useMemo(() => {
    const f = estate(ws);
    const crit = f.atRiskBy.critical;
    const imp = f.atRiskBy.important;
    const attention = f.needLook;
    const rate = f.jobsAll.successPct;
    const week = Array.from({ length: 7 }, (_, i) => {
      const end = FIXTURE_NOW - (6 - i) * DAY;
      return JOBS.filter((j) => j.workspace === ws && Date.parse(j.startedAt) <= end && Date.parse(j.startedAt) > end - DAY).length;
    });
    const sub = SUBSCRIPTIONS;
    const next = sub.contracts.map((c) => c.ends).filter((d) => d >= 0).sort((a, b) => a - b)[0] as number | undefined;
    const issues = INTEGRATIONS.filter((i) => i.health !== "healthy");
    const n = f.systems.length;
    return {
      rhel: n
        ? {
            figure: <Figure value={fmt(n)} label={plural(n, "system")} />,
            visual: <SegBar label={`${crit} critical, ${imp} important`} parts={[{ value: crit, className: "sev-critical" }, { value: imp, className: "sev-important" }, { value: n - crit - imp }]} />,
            facts: (
              <Facts wide items={[
                { lead: crit ? <SeverityIcon severity="critical" /> : undefined, label: "Critical risk", value: fmt(crit) },
                { lead: imp ? <SeverityIcon severity="important" /> : undefined, label: "Important risk", value: fmt(imp) },
                { label: "Can be fixed by a playbook", value: fmt(f.fixable) },
                { label: NO_CHECKIN_LABEL, value: fmt(f.stale.length) },
                { label: "On a supported release", value: fmt(f.supported) },
                { label: "Latest check-in", value: relTime(Math.max(...f.systems.map((s) => Date.parse(s.lastSeen) || 0))) },
              ]} />
            ),
          }
        : { figure: <Figure value="0" label="systems yet" /> },
      openshift: f.clusters.length
        ? {
            figure: <Figure value={fmt(f.clusters.length)} label={plural(f.clusters.length, "cluster")} />,
            visual: <SegBar label={`${attention} need a look`} parts={[{ value: attention, className: "sev-important" }, { value: f.clusters.length - attention }]} />,
            facts: (
              <Facts items={[
                { lead: attention ? <SeverityIcon severity="important" /> : undefined, label: "Need a look", value: fmt(attention) },
                { label: "Behind on updates", value: fmt(f.behind.length) },
                { label: "Nodes", value: fmt(f.clusters.reduce((t, c) => t + c.nodes.length, 0)) },
              ]} />
            ),
          }
        : { figure: <Figure value="0" label="clusters yet" /> },
      ansible: rate !== null
        ? {
            figure: <Figure value={`${rate}%`} label="of jobs succeeded" />,
            visual: <Bars values={week} label={`Jobs a day this week: ${week.join(", ")}`} />,
            facts: (
              <Facts items={[
                { lead: f.jobsDay.failed ? <SeverityIcon severity="important" /> : undefined, label: "Failed in 24 h", value: fmt(f.jobsDay.failed) },
                { label: "Finished runs", value: fmt(f.jobsAll.finished) },
                { label: "Last run", value: relTime(Math.max(...JOBS.filter((j) => j.workspace === ws).map((j) => Date.parse(j.startedAt)))) },
              ]} />
            ),
          }
        : { figure: <Figure value="0" label="jobs yet" /> },
      acs: {
        figure: <Figure value={fmt(f.cves.length)} label={plural(f.cves.length, "CVE")} />,
        visual: <SegBar label="CVEs by severity" parts={(["critical", "important", "moderate", "low"] as const).map((k) => ({ value: f.cveBy[k], className: `sev-${k}` }))} />,
        facts: (
          <Facts items={[
            { lead: f.cveBy.critical ? <SeverityIcon severity="critical" /> : undefined, label: "Critical", value: fmt(f.cveBy.critical) },
            { lead: f.cveBy.important ? <SeverityIcon severity="important" /> : undefined, label: "Important", value: fmt(f.cveBy.important) },
            { label: "Highest CVSS score", value: f.topCve ? f.topCve.cvss.toFixed(1) : "None" },
          ]} />
        ),
      },
      subscriptions: {
        figure: <Figure value={fmt(sub.active)} label="active" />,
        visual: <SegBar label={`${sub.expired} expired, ${sub.expiringSoon} expiring soon`} parts={[{ value: sub.expired, className: "sev-important" }, { value: sub.expiringSoon, className: "sev-moderate" }, { value: sub.active }]} />,
        facts: (
          <Facts items={[
            { lead: sub.expired ? <SeverityIcon severity="important" /> : undefined, label: "Expired", value: fmt(sub.expired) },
            { lead: sub.expiringSoon ? <SeverityIcon severity="moderate" /> : undefined, label: "Expiring soon", value: fmt(sub.expiringSoon) },
            { label: "Next to expire", value: next === undefined ? "None" : `in ${next} ${plural(next, "day")}` },
          ]} />
        ),
      },
      iam: {
        figure: <Figure value={fmt(WORKSPACES.length)} label={plural(WORKSPACES.length, "workspace")} />,
        visual: <SegBar parts={WORKSPACES.map((w) => ({ value: Math.max(1, systemsIn(w.id).length) }))} />,
        facts: (
          <Facts items={[
            { label: "Systems in all", value: fmt(WORKSPACES.reduce((t, w) => t + systemsIn(w.id).length, 0)) },
            { label: "Clusters in all", value: fmt(CLUSTERS.length) },
            { label: "Read-only workspaces", value: fmt(WORKSPACES.filter((w) => w.readOnly).length) },
          ]} />
        ),
      },
      "console-settings": {
        figure: <Figure value={fmt(INTEGRATIONS.length)} label={plural(INTEGRATIONS.length, "integration")} />,
        visual: <SegBar label={`${issues.length} with problems`} parts={[{ value: issues.length, className: "sev-important" }, { value: INTEGRATIONS.length - issues.length }]} />,
        facts: (
          <Facts items={[
            { lead: issues.length ? <SeverityIcon severity="important" /> : undefined, label: "Need a look", value: fmt(issues.length) },
            { label: "Working", value: fmt(INTEGRATIONS.length - issues.length) },
            { label: "Degraded", value: fmt(INTEGRATIONS.filter((i) => i.health === "degraded").length) },
          ]} />
        ),
      },
    };
  }, [ws]);
}

export function ServicesPage({ r }: { r: Resolved }) {
  const ws = r.ws;
  const [q, setQ] = useState("");
  const [view, setView] = useState<View>("all");
  const favorites = useFavorites();
  const live = useLive(ws);
  const ql = q.trim().toLowerCase();
  const match = (s: Service) => !ql || [s.name, s.shortName, s.description, s.category].some((t) => t.toLowerCase().includes(ql));
  const ordered = CATEGORY_ORDER.flatMap((cat) => SERVICES.filter((s) => s.category === cat));
  const visible = ordered.filter((s) => match(s) && (view !== "starred" || favorites.includes(s.id)));
  const used = view === "new" ? [] : visible.filter((s) => s.built);
  const fresh = view === "used" ? [] : visible.filter((s) => !s.built);
  const lead = used.filter((s) => LEAD.has(s.id));
  const more = used.filter((s) => !LEAD.has(s.id));
  const shown = used.length + fresh.length;
  const tabs: { id: View; label: string; n: number }[] = [
    { id: "all", label: "All", n: SERVICES.length },
    { id: "used", label: "In use", n: SERVICES.filter((s) => s.built).length },
    { id: "new", label: "Not set up", n: SERVICES.filter((s) => !s.built).length },
    { id: "starred", label: "Starred", n: favorites.length },
  ];

  const star = (s: Service) => {
    const fav = favorites.includes(s.id);
    return (
      <KitButton variant="ghost" size="icon-sm" className={`${sc.star} hcc-svc-star`} aria-pressed={fav}
        aria-label={fav ? `Remove star from ${s.name}` : `Star ${s.name}`} onClick={() => toggleFavorite(s.id)}>
        {fav ? <StarIcon aria-hidden /> : <OutlinedStarIcon aria-hidden />}
      </KitButton>
    );
  };
  const inUse = (s: Service, size: "lead" | "compact") => (
    <li key={s.id}>
      <ServiceCard
        id={s.id}
        size={size}
        href={serviceHref(ws, s.id)}
        onClick={() => focusAfterNav.request()}
        tone={GROUP_TONE[s.category] ?? "gray"}
        name={CARD_NAME[s.id] ?? s.name}
        fullName={s.name}
        group={s.category}
        logo={<ServiceLogo service={s} onTile />}
        description={CARD_LINE[s.id] ?? s.description}
        live={live[s.id]}
        star={star(s)}
      />
    </li>
  );
  const heading = (id: string, label: string, n: number) => (
    <h2 id={id} className="hcc-svc-h2">
      {label}
      <span className="pf-v6-u-font-size-sm pf-v6-u-font-weight-normal pf-v6-u-text-color-subtle">{n}</span>
    </h2>
  );

  return (
    <PageFrame roomy header={{
      eyebrow: <span className="hcc-svc-eyebrow">Console</span>,
      title: "All services",
      summary: `${tabs[1].n} in use in ${r.wsName}, ${tabs[2].n} not set up yet. Star one to keep it at the top of the service switcher.`,
    }}>
      <div className="hcc-svc">
        <div className="hcc-svc-bar">
          <ToggleGroup className="pfk-seg pfk-seg-md hcc-svc-tabs" aria-label="Show">
            {tabs.map((t) => (
              <ToggleGroupItem key={t.id} buttonId={`svc-view-${t.id}`} isSelected={view === t.id} onChange={() => setView(t.id)}
                text={<>{t.label} <span className="hcc-svc-n">{t.n}</span></>} />
            ))}
          </ToggleGroup>
          <SearchInput className="hcc-svc-filter" aria-label="Filter services" placeholder="Filter services" value={q} onChange={(_e, v) => setQ(v)} onClear={() => setQ("")} />
        </div>

        <p className="pf-v6-screen-reader" aria-live="polite">
          {ql || view !== "all" ? `${shown} of ${SERVICES.length} services` : ""}
        </p>

        {shown === 0 ? (
          <EmptyState titleText={view === "starred" && !ql ? "No starred services" : ql ? `No service matches “${q.trim()}”` : "No services here"} headingLevel="h2" icon={view === "starred" && !ql ? OutlinedStarIcon : SearchIcon}>
            <EmptyStateBody>{view === "starred" && !ql ? "Star a service to keep it here and at the top of the service switcher." : "Try a product name such as OpenShift, or a task such as patching."}</EmptyStateBody>
            <EmptyStateFooter>
              <EmptyStateActions>
                <Button variant="tertiary" size="sm" onClick={() => { setQ(""); setView("all"); }}>Show all services</Button>
              </EmptyStateActions>
            </EmptyStateFooter>
          </EmptyState>
        ) : (
          <div className="hcc-svc-groups">
            {used.length > 0 && (
              <section aria-labelledby="svc-used">
                {heading("svc-used", "In use", used.length)}
                <div className={sc.tiers}>
                  {lead.length > 0 && <ul className={sc.lead}>{lead.map((s) => inUse(s, "lead"))}</ul>}
                  {more.length > 0 && <ul className={sc.more}>{more.map((s) => inUse(s, "compact"))}</ul>}
                </div>
              </section>
            )}
            {fresh.length > 0 && (
              <section aria-labelledby="svc-new">
                {heading("svc-new", "Not set up", fresh.length)}
                <ul className={sc.notSetUp}>
                  {fresh.map((s) => (
                    <li key={s.id}>
                      <ServiceCard
                        id={s.id}
                        href={serviceHref(ws, s.id)}
                        onClick={() => focusAfterNav.request()}
                        tone={GROUP_TONE[s.category] ?? "gray"}
                        name={s.name}
                        group={s.category}
                        logo={<ServiceLogo service={s} onTile />}
                        description={s.description}
                        star={star(s)}
                        action={
                          <Button variant="tertiary" size="sm" component={Link as unknown as "a"} {...({ href: serviceHref(ws, s.id, "get-started") } as object)}
                            onClick={() => focusAfterNav.request()} aria-label={`Set up ${s.name}`}>Set up</Button>
                        }
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </PageFrame>
  );
}
