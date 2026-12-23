import { SERVICES, WORKSPACES } from "@a/data/seed/services";
import { CLUSTERS, CVES, FINDINGS, JOBS, SYSTEMS } from "@a/data/seed/records";
import { flattenNav, hrefFor } from "@a/lib/nav";
import type { Finding, IconName, ServiceId, WorkspaceId } from "@a/data/types";

export type SearchGroup = "Services" | "Pages" | "Resources" | "Workspaces";

export interface SearchItem {
  id: string;
  group: SearchGroup;
  label: string;

  context: string;
  kind: string;
  href: string;
  icon: IconName;
  serviceId?: ServiceId;
  keywords: string[];
  mono?: boolean;
  workspace?: WorkspaceId;
}

export function buildSearchIndex(ws: string, findings: readonly Finding[] = FINDINGS): SearchItem[] {
  const items: SearchItem[] = [];

  for (const s of SERVICES) {
    items.push({
      id: `svc:${s.id}`,
      group: "Services",
      label: s.name,
      context: s.category,
      kind: "Service",
      href: hrefFor(ws, s.id),
      icon: s.icon,
      serviceId: s.id,
      keywords: [s.shortName, s.description],
    });
    if (!s.built) continue;
    for (const { leaf, trail } of flattenNav(s.nav)) {
      if (leaf.path === "") continue;
      items.push({
        id: `nav:${s.id}:${leaf.id}`,
        group: "Pages",
        label: leaf.label,
        context: [s.shortName, ...trail.map((t) => t.label)].join(" › "),
        kind: "Page",
        href: hrefFor(ws, s.id, leaf.path),
        icon: leaf.icon ?? trail[0]?.icon ?? s.icon,
        serviceId: s.id,
        keywords: [s.name, ...trail.map((t) => t.label), ...(leaf.keywords ?? [])],
      });
    }
  }

  for (const sys of SYSTEMS.filter((x) => x.workspace === ws)) {
    items.push({
      id: `sys:${sys.id}`,
      group: "Resources",
      label: sys.hostname,
      context: `RHEL › Inventory › Systems · ${sys.os} · ${sys.role}`,
      kind: "RHEL system",
      href: hrefFor(ws, "rhel", `inventory/systems/${sys.id}`),
      icon: "server",
      serviceId: "rhel",
      keywords: [sys.ipv4, ...sys.tags, sys.role],
      mono: true,
    });
  }
  for (const c of CLUSTERS.filter((x) => x.workspace === ws)) {
    items.push({
      id: `cl:${c.id}`,
      group: "Resources",
      label: c.displayName,
      context: `OpenShift › Clusters · ${c.type} ${c.version} · ${c.region}`,
      kind: "Cluster",
      href: hrefFor(ws, "openshift", `clusters/${c.id}`),
      icon: "cube",
      serviceId: "openshift",
      keywords: [c.provider, c.region],
      mono: true,
    });
    for (const n of c.nodes.filter((n) => n.systemId)) {
      items.push({
        id: `node:${c.id}:${n.name}`,
        group: "Resources",
        label: n.name,
        context: `OpenShift › Clusters › ${c.displayName} · ${n.role} node`,
        kind: "Cluster node",
        href: hrefFor(ws, "openshift", `clusters/${c.id}`) + `?node=${n.name}`,
        icon: "network",
        serviceId: "openshift",
        keywords: [c.displayName, "node"],
        mono: true,
      });
    }
  }
  for (const f of findings.filter((x) => x.workspace === ws)) {
    items.push({
      id: `rec:${f.id}`,
      group: "Resources",
      label: f.title,
      context: `RHEL › Advisor › Recommendations · ${cap(f.severity)} · ${f.affectedSystemIds.length} systems`,
      kind: "Recommendation",
      href: hrefFor(ws, "rhel", `advisor/recommendations/${f.id}`),
      icon: "activity",
      serviceId: "rhel",
      keywords: [f.category, ...f.affectedSystemIds.map((id) => SYSTEMS.find((s) => s.id === id)?.hostname ?? "")],
    });
  }
  for (const c of CVES) {
    const sysCount = c.rhelSystems[ws as WorkspaceId]?.length ?? 0;
    const clCount = c.clusters[ws as WorkspaceId]?.length ?? 0;
    if (sysCount)
      items.push({
        id: `cve:rhel:${c.id}`,
        group: "Resources",
        label: c.id,
        context: `RHEL › Vulnerability › CVEs · ${sysCount} systems · CVSS ${c.cvss}`,
        kind: "CVE",
        href: hrefFor(ws, "rhel", `vulnerability/cves/${c.id}`),
        icon: "shield",
        serviceId: "rhel",
        keywords: [c.title],
        mono: true,
      });
    if (clCount)
      items.push({
        id: `cve:ocp:${c.id}`,
        group: "Resources",
        label: c.id,
        context: `OpenShift › Vulnerability › CVEs · ${clCount} clusters · CVSS ${c.cvss}`,
        kind: "CVE",
        href: hrefFor(ws, "openshift", `vulnerability/cves/${c.id}`),
        icon: "shield",
        serviceId: "openshift",
        keywords: [c.title],
        mono: true,
      });
  }
  for (const j of JOBS.filter((x) => x.workspace === ws)) {
    items.push({
      id: `job:${j.id}`,
      group: "Resources",
      label: `Job #${j.number} · ${j.template}`,
      context: `Ansible › Automation Analytics › Job explorer · ${cap(j.status)}`,
      kind: "Job run",
      href: hrefFor(ws, "ansible", `analytics/job-explorer/${j.id}`),
      icon: "flash",
      serviceId: "ansible",
      keywords: [j.inventory, j.failedHost ?? ""],
    });
  }
  for (const w of WORKSPACES) {
    if (w.id === ws) continue;
    items.push({
      id: `ws:${w.id}`,
      group: "Workspaces",
      label: `Switch to ${w.name}`,
      context: w.description,
      kind: "Workspace",
      href: `/${w.id}`,
      icon: "grid",
      keywords: ["workspace", w.name],
      workspace: w.id,
    });
  }
  return items;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function scoreItem(item: SearchItem, q: string): number {
  if (!q) return 0;
  const query = q.toLowerCase().trim();
  const label = item.label.toLowerCase();
  if (label === query) return 100;
  if (label.startsWith(query)) return 80;
  if (label.split(/[\s\-·]+/).some((w) => w.startsWith(query))) return 60;
  if (label.includes(query)) return 45;
  const tokens = query.split(/\s+/);
  const hay = [item.label, item.context, item.kind, ...item.keywords].join(" ").toLowerCase();
  if (tokens.every((t) => hay.includes(t))) return 25;
  return 0;
}
