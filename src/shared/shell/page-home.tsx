"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, EmptyState, EmptyStateActions, EmptyStateBody, EmptyStateFooter, Grid, GridItem, List, ListItem, Stack, Tab, Tabs, TabTitleText } from "@patternfly/react-core";
import { useFavorites, useRecents } from "@a/data/stores";
import { SERVICE_BY_ID } from "@a/data/seed/services";
import { CircleCheck, Server, Shield, TriangleAlert } from "@shared/icons";
import { BarList, Card, CardFootLink, Kpi, KpiRow, MetricList } from "@shared/kit/kit";
import { ArrowRightIcon, ExclamationCircleIcon, ExclamationTriangleIcon, WrenchIcon } from "@shared/pf/pf-icons";
import { openShell } from "./events";
import { HOMES, setHomePref, useHomePref } from "./home-pref";
import { serviceHref, wsHref, type Resolved } from "./model";
import { PageFrame, ReadOnlyTop } from "./page-frame";
import { HomeOverview } from "./home-overview";

type HomeTab = "overview" | "estate";

export function HomePage({ r }: { r: Resolved }) {
  const params = useSearchParams();
  const [tab, setTab] = useState<HomeTab>(params.get("tab") === "estate" ? "estate" : "overview");
  const pick = (t: HomeTab) => {
    setTab(t);
    const next = new URLSearchParams(params.toString());
    if (t === "overview") next.delete("tab"); else next.set("tab", t);
    const qs = next.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  };
  const home = useHomePref();
  if (home !== "dashboard") return <OtherHome r={r} name={HOMES.find((h) => h.id === home)!.name} />;
  return (
    <div className="hcc-pg hcc-home">
      <ReadOnlyTop r={r} />
      <Tabs activeKey={tab} onSelect={(_e, k) => pick(k as HomeTab)} aria-label="Home views" className="hcc-home-tabs">
        <Tab eventKey="overview" title={<TabTitleText>Overview</TabTitleText>} />
        <Tab eventKey="estate" title={<TabTitleText>Estate</TabTitleText>} />
      </Tabs>
      {tab === "overview" ? <HomeOverview ws={r.ws} readOnly={r.readOnly} /> : <EstateView r={r} />}
    </div>
  );
}

function OtherHome({ r, name }: { r: Resolved; name: string }) {
  return (
    <PageFrame header={{ title: name, summary: `Home in ${r.wsName}` }}>
      <EmptyState titleText="Not on PatternFly yet" headingLevel="h2" icon={WrenchIcon}>
        <EmptyStateBody>{name} is still being moved to PatternFly. The Dashboard is ready, and you can switch back to {name} in Settings at any time.</EmptyStateBody>
        <EmptyStateFooter>
          <EmptyStateActions><Button variant="primary" onClick={() => setHomePref("dashboard")}>Use the Dashboard</Button></EmptyStateActions>
          <EmptyStateActions><Button variant="link" onClick={() => openShell("preferences", { section: "home" })}>Home page settings</Button></EmptyStateActions>
        </EmptyStateFooter>
      </EmptyState>
    </PageFrame>
  );
}

const DECISIONS = [
  { id: "a", sev: "critical", title: "ocp-prod-west is degraded", ago: "12 min ago" },
  { id: "b", sev: "important", title: "Review rhel-prod-07, new memory leak match", ago: "51 min ago" },
  { id: "c", sev: "important", title: "CVE-2026-1842 affects 4 production systems", ago: "9 h ago" },
] as const;

const NEWS = [
  { title: "RHEL 9.6 images are available in Image Builder", when: "Today" },
  { title: "OpenShift 4.18.3 is on the stable channel", when: "Yesterday" },
  { title: "Advisor added 6 recommendations for kernel 5.14", when: "2 days ago" },
  { title: "Ansible job templates can run on a schedule per workspace", when: "Last week" },
];

function EstateView({ r }: { r: Resolved }) {
  const ws = r.ws;
  const favs = useFavorites();
  const recents = useRecents(ws);
  return (
    <div className="hcc-dash">
      <header className="hcc-dash-head">
        <div className="hcc-dash-titles">
          <h1 id="page-title" tabIndex={-1} className="hcc-dash-h1">Estate</h1>
          <p className="hcc-dash-muted">{r.wsName}: systems, clusters and automation, and what needs a look.</p>
        </div>
      </header>
      <Stack hasGutter>
        <KpiRow>
          <Kpi href={serviceHref(ws, "rhel", "advisor/recommendations")} icon={TriangleAlert} label="Important recommendations" value="10" delta="33% of 30" deltaTone="warn" hint="Review recommendations" />
          <Kpi href={serviceHref(ws, "rhel", "vulnerability/cves")} icon={Shield} label="CVEs with exposure" value="42" delta="+3" deltaTone="danger" hint="Open vulnerabilities" />
          <Kpi icon={Server} label="Systems" value="164" bar={96} line="157 of 164 checking in" />
          <Kpi icon={CircleCheck} label="Job success rate" value="92%" delta="−2 pts" />
        </KpiRow>

        <Grid hasGutter>
          <GridItem md={12} xl={7}>
            <Card title="Needs your decision" count={DECISIONS.length} flush footer={<CardFootLink href={wsHref(ws, "inbox")}>Open Inbox</CardFootLink>}>
              <List isPlain isBordered className="hcc-flush-inset pf-v6-u-py-sm">
                {DECISIONS.map((d) => (
                  <ListItem key={d.id} icon={d.sev === "critical"
                    ? <ExclamationCircleIcon className="pf-v6-u-icon-color-status-danger" aria-label="Critical" />
                    : <ExclamationTriangleIcon className="pf-v6-u-icon-color-status-warning" aria-label="Important" />}>
                    <Link href={wsHref(ws, "inbox")}>{d.title}</Link>
                    <span className="pf-v6-u-text-color-subtle pf-v6-u-font-size-sm"> · {d.ago}</span>
                  </ListItem>
                ))}
              </List>
            </Card>
          </GridItem>
          <GridItem md={12} xl={5}>
            <Card title="Your services" count={favs.length} footer={<CardFootLink href={wsHref(ws, "services")}>All services</CardFootLink>}>
              {favs.length === 0 ? (
                <p className="pf-v6-u-text-color-subtle">Star a service on All services and it shows here and in the sidebar.</p>
              ) : (
                <List isPlain>
                  {favs.map((id) => SERVICE_BY_ID[id]).filter(Boolean).map((s) => (
                    <ListItem key={s.id}>
                      <Link href={serviceHref(ws, s.id)}>{s.name}</Link>
                      <span className="pf-v6-u-text-color-subtle pf-v6-u-font-size-sm"> · {s.category}</span>
                    </ListItem>
                  ))}
                </List>
              )}
            </Card>
          </GridItem>

          <GridItem md={6} xl={4}>
            <Card title="Estate" flush>
              <MetricList items={[
                { label: "RHEL systems", value: "164", note: "78 at risk", tone: "warn", href: serviceHref(ws, "rhel", "inventory/systems") },
                { label: "OpenShift clusters", value: "12", note: "1 degraded", tone: "danger", href: serviceHref(ws, "openshift") },
                { label: "Ansible job runs, 24 h", value: "132", note: "none failed", href: serviceHref(ws, "ansible") },
                { label: "Subscriptions", value: "42", note: "3 expiring", tone: "warn", href: serviceHref(ws, "subscriptions") },
              ]} />
            </Card>
          </GridItem>
          <GridItem md={6} xl={4}>
            <Card title="Recommendations by severity" subtitle="30 open across RHEL">
              <BarList label="Recommendations by severity" total={30} items={[
                { key: "critical", label: "Critical", value: 2, tone: "critical", href: serviceHref(ws, "rhel", "advisor/recommendations") },
                { key: "important", label: "Important", value: 8, tone: "important", href: serviceHref(ws, "rhel", "advisor/recommendations") },
                { key: "moderate", label: "Moderate", value: 14, href: serviceHref(ws, "rhel", "advisor/recommendations") },
                { key: "low", label: "Low", value: 6, href: serviceHref(ws, "rhel", "advisor/recommendations") },
              ]} />
            </Card>
          </GridItem>
          <GridItem md={12} xl={4}>
            <Card title="Recently visited" count={recents.length}>
              {recents.length === 0 ? (
                <p className="pf-v6-u-text-color-subtle">Pages you open in {r.wsName} show up here.</p>
              ) : (
                <List isPlain>
                  {recents.slice(0, 6).map((e) => (
                    <ListItem key={e.href}>
                      <Link href={e.href}>{e.title}</Link>
                      <span className="pf-v6-u-text-color-subtle pf-v6-u-font-size-sm"> · {e.kind}</span>
                    </ListItem>
                  ))}
                </List>
              )}
            </Card>
          </GridItem>

          <GridItem span={12}>
            <Card title="What's new" footer={<CardFootLink href={wsHref(ws, "get-started")}>Get started</CardFootLink>}>
              <List isPlain isBordered>
                {NEWS.map((n) => (
                  <ListItem key={n.title} icon={<ArrowRightIcon className="pf-v6-u-icon-color-subtle" />}>
                    {n.title} <span className="pf-v6-u-text-color-subtle pf-v6-u-font-size-sm">· {n.when}</span>
                  </ListItem>
                ))}
              </List>
            </Card>
          </GridItem>
        </Grid>
      </Stack>
    </div>
  );
}
