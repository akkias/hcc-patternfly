import { getService, getWorkspace, SERVICES } from "@a/data/seed/services";
import { clusterById, cveById, findingById, JOBS, systemById } from "@a/data/seed/records";
import type { NavGroup, NavLeaf, NavNode, Service, ServiceId } from "@a/data/types";

export const RESERVED_SEGMENTS = new Set(["services", "inbox", "operations", "get-started", "settings", "components"]);

export function homeLabel(home: "dashboard" | "briefing" | "foryou") {
  return home === "foryou" ? "For You" : home === "briefing" ? "Briefing" : "Home";
}

export function hrefFor(ws: string, service: string, path = "") {
  return `/${ws}/${service}${path ? `/${path}` : ""}`;
}

export function flattenNav(nodes: NavNode[], trail: NavGroup[] = []): { leaf: NavLeaf; trail: NavGroup[] }[] {
  return nodes.flatMap((n) => (n.kind === "link" ? [{ leaf: n, trail }] : flattenNav(n.children, [...trail, n])));
}

export function matchNav(service: Service, subPath: string) {
  const parts = subPath.split("/").filter(Boolean);
  let best: { leaf: NavLeaf; trail: NavGroup[] } | undefined;
  let bestLen = -1;
  for (const entry of flattenNav(service.nav)) {
    const lp = entry.leaf.path.split("/").filter(Boolean);
    const isPrefix = lp.every((seg, i) => parts[i] === seg);
    if (isPrefix && lp.length > bestLen) {
      best = entry;
      bestLen = lp.length;
    }
  }
  return best ? { ...best, exact: bestLen === parts.length } : undefined;
}

export interface Crumb {
  label: string;
  href?: string;
}

export interface Location {
  ws: string;
  service: Service | null;
  title: string;
  kind: string;
  crumbs: Crumb[];
  activeLeafId?: string;
  activeGroupIds: string[];
}

const FILTER_LABELS: Record<string, string> = {
  status: "Status",
  health: "Health",
  tag: "Tag",
  severity: "Severity",
  affected: "Affected",
  os: "OS",
};

const FILTER_VALUES: Record<string, readonly string[]> = {
  severity: ["critical", "important", "moderate", "low"],
  status: ["failed", "running", "successful"],
  health: ["degraded", "warning", "unknown", "healthy"],
  affected: ["new"],
};

function describeFilters(query: URLSearchParams | undefined) {
  if (!query) return "";
  const bits: string[] = [];
  for (const [k, v] of query.entries()) {
    if (k === "from") continue;
    const label = FILTER_LABELS[k];

    if (FILTER_VALUES[k] && !FILTER_VALUES[k].includes(v)) continue;
    if (label) bits.push(`${label}: ${k === "tag" ? v : v.charAt(0).toUpperCase() + v.slice(1)}`);
  }
  return bits.join(", ");
}

export function describeLocation(pathname: string, query?: URLSearchParams): Location {
  const [ws = "", serviceId, ...rest] = pathname.split("/").filter(Boolean);
  const workspace = getWorkspace(ws);
  if (!serviceId) {
    return { ws, service: null, title: "Briefing", kind: "Home", crumbs: [{ label: "Briefing" }], activeGroupIds: [] };
  }
  if (serviceId === "inbox") {
    return { ws, service: null, title: "Inbox", kind: "Inbox", crumbs: [{ label: "Inbox" }], activeGroupIds: [] };
  }
  if (serviceId === "operations") {
    return { ws, service: null, title: "Operations", kind: "Operations", crumbs: [{ label: "Operations" }], activeGroupIds: [] };
  }
  if (serviceId === "get-started") {
    return { ws, service: null, title: "Get started", kind: "Get started", crumbs: [{ label: "Get started" }], activeGroupIds: [] };
  }
  if (serviceId === "components") {
    return { ws, service: null, title: "Components", kind: "Page", crumbs: [{ label: "Components" }], activeGroupIds: [] };
  }
  if (serviceId === "settings") {
    return { ws, service: null, title: "Layout & appearance", kind: "Settings", crumbs: [{ label: "Layout & appearance" }], activeGroupIds: [] };
  }
  if (serviceId === "services") {
    return { ws, service: null, title: "All services", kind: "Catalog", crumbs: [{ label: "All services" }], activeGroupIds: [] };
  }
  const service = getService(serviceId);
  if (!service || !workspace) {
    return { ws, service: null, title: "Not found", kind: "Page", crumbs: [], activeGroupIds: [] };
  }
  const subPath = rest.join("/");
  const match = matchNav(service, subPath);
  const crumbs: Crumb[] = [{ label: service.shortName, href: hrefFor(ws, service.id) }];
  if (match) {
    match.trail.forEach((g) => crumbs.push({ label: g.label }));
    if (match.leaf.path !== "") crumbs.push({ label: match.leaf.label, href: hrefFor(ws, service.id, match.leaf.path) });
  }
  let title = match && match.leaf.label !== "Overview" ? match.leaf.label : `${service.shortName} overview`;
  let kind = "Page";
  if (match && !match.exact) {
    const recordId = decodeURIComponent(rest[rest.length - 1] ?? "");
    const rec = recordTitle(service.id, match.leaf.path, recordId);

    title = rec?.title ?? (match.leaf.path === "" ? "Page not found" : recordId);
    kind = rec?.kind ?? "Record";
    crumbs.push({ label: title });
  } else {
    const filters = describeFilters(query);
    if (filters) {
      title = `${title} · ${filters}`;
      kind = "Filtered list";
    }
  }
  return {
    ws,
    service,
    title,
    kind,
    crumbs,
    activeLeafId: match?.leaf.id,
    activeGroupIds: match?.trail.map((g) => g.id) ?? [],
  };
}

function recordTitle(service: ServiceId, listPath: string, id: string): { title: string; kind: string } | undefined {
  if (listPath === "inventory/systems") {
    const s = systemById(id);
    return s && { title: s.hostname, kind: "System" };
  }
  if (listPath === "advisor/recommendations" && service === "rhel") {
    const f = findingById(id);
    return f && { title: f.title, kind: "Recommendation" };
  }
  if (listPath === "vulnerability/cves") {
    const c = cveById(id);
    return c && { title: c.id, kind: "CVE" };
  }
  if (listPath === "clusters") {
    const c = clusterById(id);
    return c && { title: c.displayName, kind: "Cluster" };
  }
  if (listPath === "analytics/job-explorer") {
    const j = JOBS.find((x) => x.id === id);
    return j && { title: `Job #${j.number}`, kind: "Job run" };
  }
  return undefined;
}

export function withFrom(href: string, from: string) {
  const sep = href.includes("?") ? "&" : "?";
  return `${href}${sep}from=${encodeURIComponent(from)}`;
}

export function servicesByCategory() {
  const map = new Map<string, Service[]>();
  for (const s of SERVICES) {
    if (!map.has(s.category)) map.set(s.category, []);
    map.get(s.category)!.push(s);
  }
  return map;
}
