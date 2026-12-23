import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ShellPage } from "@shared/shell/ShellPage";
import { routePage } from "@shared/shell/page-routes";

type Props = { params: Promise<{ ws: string; slug?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const pathOf = (ws: string, slug: string[]) => `/${ws}/${slug.join("/")}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ws, slug = [] } = await params;
  const { kind, r } = routePage(pathOf(ws, slug));
  if (kind === "not-found") return { title: "Not found · Hybrid Cloud Console" };
  return { title: `${r.title} · ${r.wsName} · Hybrid Cloud Console` };
}

export default async function Page({ params, searchParams }: Props) {
  const { ws, slug = [] } = await params;

  if (slug.length === 1 && slug[0] === "settings") {
    const raw = (await searchParams).settings;
    redirect(`/${ws}?settings=${encodeURIComponent(typeof raw === "string" ? raw : "layout")}`);
  }
  const path = pathOf(ws, slug);
  if (routePage(path).kind === "not-found") notFound();
  return <ShellPage path={path} />;
}
