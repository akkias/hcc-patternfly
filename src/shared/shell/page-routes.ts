import { getWorkspace } from "@a/data/seed/services";
import { resolve, serviceLeaves, type Resolved } from "./model";

export type PageKind =
  | "home" | "inbox" | "services" | "components" | "get-started" | "operations"
  | "service-overview" | "service-page" | "record" | "not-found";

export type RoutedPage = { kind: PageKind; r: Resolved };

function recordOf(r: Resolved, pathname: string): Resolved | null {
  const s = r.service;
  if (!s) return null;
  const rest = pathname.split("/").filter(Boolean).slice(2).join("/");
  const parent = serviceLeaves(s)
    .filter((l) => l.path && rest.startsWith(`${l.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];
  if (!parent) return null;
  const id = rest.slice(parent.path.length + 1);
  if (!id || id.includes("/")) return null;
  const pr = resolve(`/${r.ws}/${s.id}/${parent.path}`);
  return { ...pr, title: id, crumbs: [...pr.crumbs.slice(0, -1), { label: parent.label, href: `/${r.ws}/${s.id}/${parent.path}` }, { label: id }] };
}

export function routePage(pathname: string): RoutedPage {
  const r = resolve(pathname);
  if (!getWorkspace(r.ws)) return { kind: "not-found", r };
  if (r.place === "console") {
    if (!r.known) return { kind: "not-found", r };
    return { kind: r.pageId as PageKind, r };
  }
  if (r.known) return { kind: r.pageId && r.service && serviceLeaves(r.service).find((l) => l.id === r.pageId)?.path === "" ? "service-overview" : "service-page", r };
  const rec = recordOf(r, pathname);
  return rec ? { kind: "record", r: rec } : { kind: "not-found", r };
}
