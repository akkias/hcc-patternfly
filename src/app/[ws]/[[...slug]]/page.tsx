import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SERVICES, WORKSPACES } from "@a/data/seed/services";
import { ShellPage } from "@shared/shell/ShellPage";
import { CONSOLE_PAGES, serviceLeaves } from "@shared/shell/model";
import { routePage } from "@shared/shell/page-routes";
import { ClientRedirect } from "@shared/static/ClientRedirect";

type Props = { params: Promise<{ ws: string; slug?: string[] }> };

const pathOf = (ws: string, slug: string[]) => `/${ws}/${slug.join("/")}`;
const split = (path: string) => path.split("/").filter(Boolean);

export function generateStaticParams() {
  const paths = [
    ...CONSOLE_PAGES.map((p) => split(p.path)),
    ...SERVICES.flatMap((s) => serviceLeaves(s).map((l) => [s.id, ...split(l.path)])),
    ["settings"],
  ];
  return WORKSPACES.flatMap((w) => paths.map((slug) => ({ ws: w.id, slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ws, slug = [] } = await params;
  const { kind, r } = routePage(pathOf(ws, slug));
  if (kind === "not-found") return { title: "Not found · Hybrid Cloud Console" };
  return { title: `${r.title} · ${r.wsName} · Hybrid Cloud Console` };
}

export default async function Page({ params }: Props) {
  const { ws, slug = [] } = await params;
  if (slug.length === 1 && slug[0] === "settings") return <ClientRedirect to={`/${ws}`} param={{ name: "settings", fallback: "layout" }} />;
  const path = pathOf(ws, slug);
  if (routePage(path).kind === "not-found") notFound();
  return <ShellPage path={path} />;
}
