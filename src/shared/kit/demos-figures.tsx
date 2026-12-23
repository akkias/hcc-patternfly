"use client";

import { useState } from "react";
import type { CheckSection } from "@shared/ComponentCheck";
import { Archive, Download, Refresh, Trash, Wrench } from "@shared/icons";
import { UsageMeter } from "./UsageMeter";
import { PageHeader, type PageAction, type PageTab } from "./PageHeader";
import s from "./demos.module.css";
import h from "./page-header.module.css";

const ACTIONS: PageAction[] = [
  { id: "plan", label: "Plan fix", icon: Wrench, primary: true },
  { id: "export", label: "Export", icon: Download },
  { id: "refresh", label: "Check in now", icon: Refresh },
  { id: "archive", label: "Archive system", icon: Archive },
  { id: "delete", label: "Delete system", icon: Trash, danger: true },
];
const TABS: PageTab[] = [
  { id: "overview", label: "Overview" },
  { id: "advisories", label: "Advisories", count: 38 },
  { id: "cves", label: "CVEs", count: 21 },
  { id: "compliance", label: "Compliance", count: 3 },
  { id: "history", label: "History", count: 1204 },
];

function HeaderDemo({ mode }: { mode: "full" | "minimal" | "scroll" | "worst" }) {
  const [tab, setTab] = useState("overview");
  if (mode === "minimal") return <div className={s.stack}><PageHeader title="Subscriptions" sticky={false} /></div>;
  if (mode === "worst") {
    return (
      <div className={s.stack}>
        <PageHeader
          sticky={false}
          breadcrumb={[{ label: "Inventory", href: "#page-header" }, { label: "Retail stores, Factory floor and Disaster recovery", href: "#page-header" }, { label: "rhel-prod-eu-west-3-payments-gateway-blue-0142.internal.example.com" }]}
          title="rhel-prod-eu-west-3-payments-gateway-blue-0142.internal.example.com"
          status={{ label: "4 critical CVEs", tone: "critical" }}
          summary="RHEL 9.6 on a bare-metal host in the payments group, last checked in 41 days ago, with 4 critical and 21 important CVEs and 38 advisories waiting."
          actions={ACTIONS} tabs={TABS} tab={tab} onTabChange={setTab}
        />
      </div>
    );
  }
  const header = (
    <PageHeader
      sticky={mode === "scroll"}
      breadcrumb={[{ label: "Inventory", href: "#page-header" }, { label: "Systems", href: "#page-header" }, { label: "rhel-prod-01" }]}
      title="rhel-prod-01"
      status={{ label: "Needs attention", tone: "important" }}
      summary="RHEL 9.6 in Production. Last checked in 12 minutes ago."
      actions={ACTIONS} tabs={TABS} tab={tab} onTabChange={setTab}
    />
  );
  if (mode === "full") return <div className={s.stack}>{header}</div>;
  return (
    <div className={h.demoScroll} tabIndex={0} role="region" aria-label="Scrolling page with a condensing header">
      {header}
      <div className={h.demoPage}>
        <p className={s.muted}>Scroll this box. The compact bar appears once the header has left the top.</p>
        <ul className={h.demoRows}>
          {["CVE-2026-1842", "CVE-2026-0917", "CVE-2026-2210", "CVE-2026-1405", "CVE-2026-0033", "CVE-2026-2671", "CVE-2026-1190", "CVE-2026-0562", "CVE-2026-2004", "CVE-2026-1733", "CVE-2026-0288", "CVE-2026-1951"].map((c, i) => (
            <li key={c}><span>{c}</span><span>{["Critical", "Important", "Moderate", "Low"][i % 4]}</span></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export const figureSections: CheckSection[] = [
  {
    id: "usage-meter",
    title: "Usage meter",
    note: "One quota bar split by who uses it. Hover or focus a legend item to preview its segment; press Enter or Space to pin it, and again to unpin. The pin is announced. At 90% the badge reads Near limit in the important colour. Over the limit, the overage is hatched past a limit marker and the badge says by how much.",
    rows: [
      { label: "Normal", items: <UsageMeter label="Red Hat Enterprise Linux Server" unit="entitlements" limit={500} segments={[{ id: "prod", label: "Production", value: 212 }, { id: "stage", label: "Staging", value: 88 }, { id: "dev", label: "Development", value: 41 }]} /> },
      { label: "Near limit", items: <UsageMeter label="Red Hat Enterprise Linux Server" unit="entitlements" limit={500} segments={[{ id: "prod", label: "Production", value: 312 }, { id: "stage", label: "Staging", value: 104 }, { id: "dev", label: "Development", value: 46 }]} /> },
      { label: "Over limit", items: <UsageMeter label="Red Hat Enterprise Linux Server" unit="entitlements" limit={500} segments={[{ id: "prod", label: "Production", value: 348 }, { id: "stage", label: "Staging", value: 121 }, { id: "dev", label: "Development", value: 71 }]} /> },
      { label: "Worst case", items: <UsageMeter label="Red Hat OpenShift Container Platform Premium, 2 cores or 4 vCPUs, with Advanced Cluster Management" unit="cores" limit={12000} segments={[{ id: "a", label: "Retail stores, Factory floor and Disaster recovery", value: 9840 }, { id: "b", label: "Payments", value: 6 }, { id: "c", label: "Identity", value: 0 }, { id: "d", label: "Labs", value: 4120 }, { id: "e", label: "Edge", value: 1310 }]} /> },
    ],
  },
  {
    id: "page-header",
    title: "Page header",
    note: "Breadcrumb, title with a status label, one line of summary, actions and tabs. The first three actions are buttons and the rest fold into More. Tabs take one Tab stop: Left and Right arrows move and select, Home and End jump to the ends. When the header scrolls away, a compact bar with the title, tabs and primary action sticks to the top.",
    rows: [
      { label: "Full", items: <HeaderDemo mode="full" /> },
      { label: "Minimal", items: <HeaderDemo mode="minimal" /> },
      { label: "Condenses on scroll", items: <HeaderDemo mode="scroll" /> },
      { label: "Worst case", items: <HeaderDemo mode="worst" /> },
    ],
  },
];
