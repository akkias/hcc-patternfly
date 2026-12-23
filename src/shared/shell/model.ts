import { SERVICES, getService, getWorkspace, WORKSPACES, ORG } from "@a/data/seed/services";
import type { NavNode, Service } from "@a/data/types";

export const DEFAULT_WS = "production";
export { WORKSPACES, ORG };

export type ConsolePage = { id: string; label: string; path: string; section?: "main" | "help"; keys?: string };
export const CONSOLE_PAGES: ConsolePage[] = [
  { id: "home", label: "Home", path: "", section: "main", keys: "G H" },
  { id: "inbox", label: "Inbox", path: "inbox", section: "main", keys: "G I" },
  { id: "operations", label: "Operations", path: "operations", section: "main", keys: "G O" },
  { id: "get-started", label: "Get started", path: "get-started", section: "main" },
  { id: "services", label: "All services", path: "services" },
  { id: "components", label: "Components", path: "components", section: "help" },
];

export const CONSOLE_NAV = ["home", "inbox", "get-started"] as const;

export type ConsoleGroupLink = { id: string; label: string; path: string; icon: "systems" | "clusters" | "runs" | "recommendations" | "vulnerabilities" | "compliance" | "remediations" };
export type ConsoleGroup = { id: string; label: string; links: ConsoleGroupLink[] };
export const CONSOLE_GROUPS: ConsoleGroup[] = [
  { id: "fleet", label: "Fleet", links: [
    { id: "systems", label: "Systems", path: "rhel/inventory/systems", icon: "systems" },
    { id: "clusters", label: "Clusters", path: "openshift/clusters", icon: "clusters" },
    { id: "runs", label: "Automation runs", path: "ansible/analytics/job-explorer", icon: "runs" },
  ] },
  { id: "security", label: "Security", links: [
    { id: "recommendations", label: "Recommendations", path: "rhel/advisor/recommendations", icon: "recommendations" },
    { id: "vulnerabilities", label: "Vulnerabilities", path: "rhel/vulnerability/cves", icon: "vulnerabilities" },
    { id: "compliance", label: "Compliance", path: "rhel/compliance/reports", icon: "compliance" },
  ] },
  { id: "changes", label: "Changes", links: [
    { id: "remediations", label: "Remediations", path: "rhel/remediations", icon: "remediations" },
  ] },
];

export const CONSOLE_TABS = ["home", "inbox", "services", "get-started"] as const;

export const MAIN_PLACES = ["rhel", "openshift", "ansible"] as const;
export const SHELL_SERVICES: Service[] = SERVICES.filter((s) => s.built);

export const wsHref = (ws: string, path = "") => `/${ws}${path ? `/${path}` : ""}`;
export const serviceHref = (ws: string, service: string, path = "") => `/${ws}/${service}${path ? `/${path}` : ""}`;

export type Crumb = { label: string; href?: string };
export type Resolved = {
  ws: string;
  wsName: string;
  readOnly: boolean;

  place: string;
  service?: Service;

  pageId?: string;
  title: string;
  crumbs: Crumb[];
  known: boolean;
};

const leaves = (nodes: NavNode[], trail: string[] = []): { id: string; label: string; path: string; trail: string[] }[] =>
  nodes.flatMap((n) => (n.kind === "link" ? [{ id: n.id, label: n.label, path: n.path, trail }] : leaves(n.children, [...trail, n.label])));

export function resolve(pathname: string): Resolved {
  const [wsId = DEFAULT_WS, first = "", ...rest] = pathname.split("/").filter(Boolean);
  const ws = getWorkspace(wsId);
  const base = { ws: wsId, wsName: ws?.name ?? wsId, readOnly: !!ws?.readOnly };
  const service = getService(first);
  if (service) {
    const path = rest.join("/");
    const leaf = leaves(service.nav).find((l) => l.path === path);
    return {
      ...base, place: service.id, service, pageId: leaf?.id, known: !!leaf,
      title: leaf ? (leaf.path === "" ? service.shortName : leaf.label) : "Page not found",
      crumbs: [{ label: service.shortName, href: serviceHref(wsId, service.id) }, ...(leaf && leaf.path ? leaf.trail.map((t) => ({ label: t })).concat({ label: leaf.label }) : [])],
    };
  }
  const page = CONSOLE_PAGES.find((p) => p.path === [first, ...rest].join("/"));
  return {
    ...base, place: "console", pageId: page?.id, known: !!page,
    title: page ? page.label : "Page not found",
    crumbs: [{ label: page ? page.label : "Page not found" }],
  };
}

export const serviceLeaves = (s: Service) => leaves(s.nav);
