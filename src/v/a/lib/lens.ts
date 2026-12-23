import { FINDINGS, JOBS, clusterById, cveById, cvesForCluster, cvesForSystem, findingById, systemById } from "@a/data/seed/records";
import type { Finding, Health, ServiceId, Severity } from "@a/data/types";
import { SEVERITY_RANK, duration, plural, relTime } from "@a/lib/utils";
import { usageText } from "@shared/severity";

export type EntityKind = "system" | "cluster" | "finding" | "cve" | "job";
export interface LensRow {
  label: string;
  href: string;
  meta?: string;
  mono?: boolean;
  severity?: Severity;
  health?: Health;
  entity?: string;
}
export interface LensSection {
  title: string;
  service: ServiceId;
  total: number;
  href?: string;
  rows: LensRow[];
  empty: string;
}
export interface Lens {
  key: string;
  kind: EntityKind;
  kindLabel: string;
  title: string;
  mono: boolean;
  href: string;
  service: ServiceId;
  severity?: Severity;
  health?: Health;
  summary?: string;
  facts: [string, string][];
  sections: LensSection[];

  remediable?: { findingId: string; title: string; systems: number };
}

const PATHS: Record<EntityKind, string> = {
  system: "rhel/inventory/systems",
  finding: "rhel/advisor/recommendations",
  cve: "rhel/vulnerability/cves",
  cluster: "openshift/clusters",
  job: "ansible/analytics/job-explorer",
};

export const entityHref = (ws: string, kind: EntityKind, id: string) => `/${ws}/${PATHS[kind]}/${encodeURIComponent(id)}`;
export const entityKey = (kind: EntityKind, id: string) => `${kind}:${id}`;

export function entityKeyFromHref(href: string): string | null {
  const path = href.split("?")[0].split("#")[0];
  const parts = path.split("/").filter(Boolean);
  const rest = parts.slice(1).join("/");
  for (const [kind, base] of Object.entries(PATHS) as [EntityKind, string][]) {
    if (rest.startsWith(base + "/")) {
      const id = decodeURIComponent(rest.slice(base.length + 1));
      if (id && !id.includes("/")) return entityKey(kind, id);
    }
  }
  return null;
}

const bySeverity = <T extends { severity: Severity }>(xs: T[]) => [...xs].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
const worst = (xs: { severity: Severity }[]) => bySeverity(xs)[0]?.severity;
const MAX = 6;

export function resolveLens(ws: string, key: string, now: number, all: readonly Finding[] = FINDINGS): Lens | null {
  const i = key.indexOf(":");
  const kind = key.slice(0, i) as EntityKind;
  const id = key.slice(i + 1);

  if (kind === "system") {
    const s = systemById(id);
    if (!s) return null;
    const findings = bySeverity(all.filter((f) => f.affectedSystemIds.includes(s.id)));
    const cves = bySeverity(cvesForSystem(s.workspace, s.id));
    const cluster = s.clusterId ? clusterById(s.clusterId) : undefined;
    const node = cluster?.nodes.find((n) => n.systemId === s.id);
    const jobs = JOBS.filter((j) => j.workspace === s.workspace && j.failedHost === s.hostname);
    const fix = findings.find((f) => f.playbook);
    return {
      key, kind, kindLabel: "System", title: s.hostname, mono: true, service: "rhel",
      href: entityHref(s.workspace, "system", s.id),
      severity: worst([...findings, ...cves]),
      facts: [["OS", s.os], ["Role", s.role || "—"], ["Address", s.ipv4 || "—"], ["Last check-in", relTime(s.lastSeen, now)], ["Tags", s.tags.length ? s.tags.join(", ") : "—"]],
      sections: [
        {
          title: "Advisor recommendations", service: "rhel", total: findings.length, empty: "No open recommendations.",
          rows: findings.slice(0, MAX).map((f) => ({ label: f.title, href: entityHref(s.workspace, "finding", f.id), severity: f.severity, entity: entityKey("finding", f.id), meta: f.rebootRequired ? "Reboot" : undefined })),
        },
        {
          title: "Vulnerabilities", service: "rhel", total: cves.length, empty: "No known CVEs apply.",
          rows: cves.slice(0, MAX).map((c) => ({ label: c.id, mono: true, href: entityHref(s.workspace, "cve", c.id), severity: c.severity, entity: entityKey("cve", c.id), meta: Number.isFinite(c.cvss) ? `CVSS ${c.cvss.toFixed(1)}` : undefined })),
        },
        {
          title: "OpenShift", service: "openshift", total: cluster ? 1 : 0, empty: "Not a cluster node.",
          rows: cluster ? [{ label: cluster.displayName, href: entityHref(s.workspace, "cluster", cluster.id), health: cluster.health, entity: entityKey("cluster", cluster.id), meta: node ? `${node.role} · ${node.status}` : undefined }] : [],
        },
        {
          title: "Failed automation", service: "ansible", total: jobs.length, empty: "No failed job runs on this host.",
          rows: jobs.slice(0, MAX).map((j) => ({ label: `#${j.number} ${j.template}`, href: entityHref(s.workspace, "job", j.id), meta: relTime(j.startedAt, now), entity: entityKey("job", j.id) })),
        },
      ],
      remediable: fix && { findingId: fix.id, title: fix.title, systems: fix.affectedSystemIds.length },
    };
  }

  if (kind === "cluster") {
    const c = clusterById(id);
    if (!c) return null;
    const findings = bySeverity(all.filter((f) => f.relatedClusterIds.includes(c.id)));
    const cves = bySeverity(cvesForCluster(c.workspace, c.id));
    const notReady = c.nodes.filter((n) => n.status === "NotReady");
    const rhel = c.nodes.filter((n) => n.systemId);

    const pct = (n: number) => usageText(c.health, n);
    return {
      key, kind, kindLabel: "Cluster", title: c.displayName, mono: true, service: "openshift",
      href: entityHref(c.workspace, "cluster", c.id), health: c.health, summary: c.healthReason,
      facts: [["Type", `${c.type} ${c.version}`], ["Provider", `${c.provider} · ${c.region}`], ["Nodes", `${c.nodes.length}${notReady.length ? ` (${notReady.length} not ready)` : ""}`], ["CPU", pct(c.cpuUsedPct)], ["Memory", pct(c.memUsedPct)], ["Updated", relTime(c.updatedAt, now)]],
      sections: [
        {
          title: "RHEL worker nodes", service: "rhel", total: rhel.length, empty: "No nodes are registered as RHEL systems.",
          rows: rhel.slice(0, MAX).map((n) => ({ label: n.name, mono: true, href: entityHref(c.workspace, "system", n.systemId!), meta: `${n.os} · ${n.status}`, entity: entityKey("system", n.systemId!) })),
        },
        {
          title: "Advisor recommendations", service: "rhel", total: findings.length, empty: "No related recommendations.",
          rows: findings.slice(0, MAX).map((f) => ({ label: f.title, href: entityHref(c.workspace, "finding", f.id), severity: f.severity, entity: entityKey("finding", f.id) })),
        },
        {
          title: "Vulnerabilities", service: "openshift", total: cves.length, empty: "No known CVEs apply.",
          rows: cves.slice(0, MAX).map((v) => ({ label: v.id, mono: true, href: entityHref(c.workspace, "cve", v.id), severity: v.severity, entity: entityKey("cve", v.id) })),
        },
      ],
    };
  }

  if (kind === "finding") {

    const seed = findingById(id);
    const f = all.find((x) => x.id === id) ?? (seed && { ...seed, affectedSystemIds: [], newlyAffectedSystemIds: [] });
    if (!f) return null;
    const systems = f.affectedSystemIds.map(systemById).filter((x) => !!x);
    const clusters = f.relatedClusterIds.map(clusterById).filter((x) => !!x);
    const cves = f.relatedCveIds.map(cveById).filter((x) => !!x);
    return {
      key, kind, kindLabel: "Recommendation", title: f.title, mono: false, service: "rhel",
      href: entityHref(f.workspace, "finding", f.id), severity: f.severity, summary: f.summary,

      facts: [["Category", f.category], ["Affected", `${plural(f.affectedSystemIds.length, "system")}${f.newlyAffectedSystemIds.length ? ` (${f.newlyAffectedSystemIds.length} new)` : ""}`], ["Reboot", f.rebootRequired ? "Required" : "Not required"], ["Fix", f.playbook ? "Ansible playbook available" : "Manual steps"], ["First seen", relTime(f.firstSeen, now)], ["Rule ID", f.id]],
      sections: [
        {
          title: "Affected systems", service: "rhel", total: systems.length, empty: "No systems are affected.",
          rows: systems.slice(0, MAX).map((s) => ({ label: s.hostname, mono: true, href: entityHref(f.workspace, "system", s.id), meta: f.newlyAffectedSystemIds.includes(s.id) ? "New" : s.os, entity: entityKey("system", s.id) })),
        },
        {
          title: "Clusters involved", service: "openshift", total: clusters.length, empty: "No cluster nodes are affected.",
          rows: clusters.slice(0, MAX).map((c) => ({ label: c.displayName, mono: true, href: entityHref(f.workspace, "cluster", c.id), health: c.health, entity: entityKey("cluster", c.id) })),
        },
        {
          title: "Related CVEs", service: "rhel", total: cves.length, empty: "Not tied to a CVE.",
          rows: cves.slice(0, MAX).map((v) => ({ label: v.id, mono: true, href: entityHref(f.workspace, "cve", v.id), severity: v.severity, entity: entityKey("cve", v.id) })),
        },
      ],
      remediable: f.playbook && systems.length ? { findingId: f.id, title: f.title, systems: systems.length } : undefined,
    };
  }

  if (kind === "cve") {
    const c = cveById(id);
    if (!c) return null;
    const systems = (c.rhelSystems[ws as keyof typeof c.rhelSystems] ?? []).map(systemById).filter((x) => !!x);
    const clusters = (c.clusters[ws as keyof typeof c.clusters] ?? []).map(clusterById).filter((x) => !!x);
    return {
      key, kind, kindLabel: "CVE", title: c.id, mono: true, service: "rhel",
      href: entityHref(ws, "cve", c.id), severity: c.severity, summary: c.title,
      facts: [["CVSS", Number.isFinite(c.cvss) ? c.cvss.toFixed(1) : "—"], ["Published", relTime(c.published, now)], ["RHEL systems", String(systems.length)], ["Clusters", String(clusters.length)]],
      sections: [
        {
          title: "Affected RHEL systems", service: "rhel", total: systems.length, empty: "No systems in this workspace are affected.",
          rows: systems.slice(0, MAX).map((s) => ({ label: s.hostname, mono: true, href: entityHref(ws, "system", s.id), meta: s.os, entity: entityKey("system", s.id) })),
        },
        {
          title: "Affected clusters", service: "openshift", total: clusters.length, empty: "No clusters in this workspace are affected.",
          rows: clusters.slice(0, MAX).map((k) => ({ label: k.displayName, mono: true, href: entityHref(ws, "cluster", k.id), health: k.health, entity: entityKey("cluster", k.id) })),
        },
      ],
    };
  }

  if (kind === "job") {
    const j = JOBS.find((x) => x.id === id);
    if (!j) return null;
    const sys = j.failedHost ? [...new Set([j.failedHost])] : [];
    return {
      key, kind, kindLabel: "Job run", title: `#${j.number} ${j.template}`, mono: false, service: "ansible",
      href: entityHref(j.workspace, "job", j.id), severity: j.status === "failed" ? "important" : undefined, summary: j.message,
      facts: [["Status", j.status[0].toUpperCase() + j.status.slice(1)], ["Started", relTime(j.startedAt, now)], ["Duration", duration(j.durationSec)], ["Inventory", j.inventory], ["Failed host", j.failedHost ?? "—"]],
      sections: [
        {
          title: "Failed host", service: "rhel", total: sys.length, empty: "No host failed in this run.",
          rows: sys.map((h) => ({ label: h, mono: true, href: `/${j.workspace}/rhel/inventory/systems?q=${encodeURIComponent(h)}` })),
        },
      ],
    };
  }
  return null;
}
