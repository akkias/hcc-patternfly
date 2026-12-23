import { FIXTURE_NOW } from "@a/data/seed/clock";
import { CLUSTERS, CVES, FINDINGS, JOBS, SYSTEMS } from "@a/data/seed/records";
import { estateMetrics } from "@shared/metrics";

const DATA = { systems: SYSTEMS, clusters: CLUSTERS, findings: FINDINGS, jobs: JOBS, cves: CVES };
const cache = new Map<string, ReturnType<typeof compute>>();
const compute = (ws: string) => estateMetrics(DATA, ws, FIXTURE_NOW);

export function estate(ws: string) {
  let e = cache.get(ws);
  if (!e) cache.set(ws, (e = compute(ws)));
  return e;
}
export type Estate = ReturnType<typeof estate>;

export const SUBSCRIPTIONS = {
  active: 42,
  expiringSoon: 3,
  expired: 1,
  future: 2,
  contracts: [
    { id: "sub-1", name: "Red Hat Enterprise Linux Server, Premium (50 sockets)", ends: 9, status: "expiring" as const },
    { id: "sub-2", name: "OpenShift Container Platform, Standard (64 cores)", ends: 23, status: "expiring" as const },
    { id: "sub-3", name: "Ansible Automation Platform, Premium (500 nodes)", ends: 41, status: "expiring" as const },
    { id: "sub-4", name: "Smart Management add-on (25 systems)", ends: -6, status: "expired" as const },
    { id: "sub-5", name: "RHEL for SAP Solutions (12 sockets)", ends: 74, status: "future" as const },
  ],
};

export const INTEGRATIONS = [
  { id: "int-slack", name: "Slack", target: "#ops-alerts", health: "healthy" as const, note: "Last delivery 12 min ago" },
  { id: "int-snow", name: "ServiceNow", target: "Incident queue", health: "healthy" as const, note: "Last delivery 1 h ago" },
  { id: "int-splunk", name: "Splunk", target: "HTTP Event Collector", health: "degraded" as const, note: "3 failed deliveries today" },
  { id: "int-pd", name: "Webhook", target: "PagerDuty", health: "warning" as const, note: "Slow responses" },
];
