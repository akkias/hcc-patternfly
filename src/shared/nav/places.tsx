"use client";

import type { ReactNode } from "react";
import { Activity, Bug, House, LayoutGrid, MailIn, Monitor, Network, Play, Rocket, Server, ShieldAlert, ShieldCheck, Wrench } from "@shared/icons";
import { NavMenuItem, NavMenuLabel, NavMenuRule, navInitials, type SidebarNode, type SidebarSpace } from "@shared/nav/ConsoleSidebar";
import type { NextLink, Signal } from "@shared/nav/next/SidebarNext";
import { KEYS } from "@shared/shortcuts";

export type Place = {
  id: string;

  label: string;

  name?: string;
  href: string;
  icon?: ReactNode;
  current?: boolean;

  count?: number;
  signal?: Signal;

  favorite?: boolean;
};
export type MorePlaces = { items: Place[]; allHref: string };
export type Places = { tabs: Place[]; more: MorePlaces };

export const MAIN_PLACES = ["rhel", "openshift", "ansible"];

type PlaceService = { id: string; name: string; shortName: string; built: boolean };

export function placesOf<S extends PlaceService>({ ws, services, serviceId, favorites, inboxOpen, signals, logo }: {
  ws: string;
  services: readonly S[];

  serviceId?: string;
  favorites: readonly string[];
  inboxOpen: number;
  signals?: Record<string, Signal | undefined>;
  logo: (s: S) => ReactNode;
}): Places {
  const place = (s: S): Place => ({
    id: s.id, label: s.shortName, name: s.name, href: `/${ws}/${s.id}`, icon: logo(s), current: serviceId === s.id, favorite: favorites.includes(s.id),
    signal: s.id === "rhel" ? signals?.["rhel-security"] : s.id === "openshift" ? signals?.["ocp-clusters"] : undefined,
  });
  return {
    tabs: [
      { id: "console", label: "Console", name: "Console", href: `/${ws}`, icon: <Monitor />, current: !serviceId, count: serviceId && inboxOpen ? inboxOpen : undefined },
      ...services.filter((s) => MAIN_PLACES.includes(s.id)).map(place),
    ],
    more: { items: services.filter((s) => !MAIN_PLACES.includes(s.id) && (s.built || s.id === serviceId || favorites.includes(s.id))).map(place), allHref: `/${ws}/services` },
  };
}

export function consoleLinks({ ws, home, kind, inboxOpen }: { ws: string; home: string; kind: string; inboxOpen: number }): NextLink[] {
  return [
    { id: "home", label: home, href: `/${ws}`, icon: <House />, current: kind === "Home", keys: KEYS.home },
    { id: "inbox", label: "Inbox", href: `/${ws}/inbox`, icon: <MailIn />, current: kind === "Inbox", count: inboxOpen, keys: KEYS.inbox },
    { id: "services", label: "All services", href: `/${ws}/services`, icon: <LayoutGrid />, current: kind === "Catalog", keys: KEYS.services },
    { id: "get-started", label: "Get started", href: `/${ws}/get-started`, icon: <Rocket />, current: kind === "Get started" },
  ];
}

export type TaskGroup = { id: string; label: string; links: NextLink[] };
export function taskGroups({ ws, pathname }: { ws: string; pathname: string }): TaskGroup[] {
  const row = (id: string, label: string, path: string, icon: ReactNode): NextLink => {
    const href = `/${ws}/${path}`;
    return { id, label, href, icon, current: pathname === href || pathname.startsWith(`${href}/`) };
  };
  return [
    { id: "fleet", label: "Fleet", links: [
      row("systems", "Systems", "rhel/inventory/systems", <Server />),
      row("clusters", "Clusters", "openshift/clusters", <Network />),
      row("runs", "Automation runs", "ansible/analytics/job-explorer", <Play />),
    ] },
    { id: "security", label: "Security", links: [
      row("recommendations", "Recommendations", "rhel/advisor/recommendations", <ShieldAlert />),
      row("vulnerabilities", "Vulnerabilities", "rhel/vulnerability/cves", <Bug />),
      row("compliance", "Compliance", "rhel/compliance/reports", <ShieldCheck />),
    ] },
    { id: "changes", label: "Changes", links: [
      row("remediations", "Remediations", "rhel/remediations", <Wrench />),
    ] },
  ];
}

export const consoleNodes = (links: NextLink[]): SidebarNode[] => links.map((l) => ({ id: l.id, label: l.label, href: l.href, icon: l.icon }));

export function MoreItems({ more, onNavigate }: { more: MorePlaces; onNavigate?: () => void }) {
  const fav = more.items.filter((t) => t.favorite);
  const rest = more.items.filter((t) => !t.favorite);
  const row = (t: Place) => <NavMenuItem key={t.id} icon={t.icon} label={t.label} href={t.href} current={t.current} onNavigate={onNavigate} />;
  return (
    <>
      {fav.length > 0 && <><NavMenuLabel>Favorites</NavMenuLabel>{fav.map(row)}<NavMenuRule /></>}
      <NavMenuLabel>More services</NavMenuLabel>
      {rest.map(row)}
      <NavMenuRule />
      <NavMenuItem icon={<LayoutGrid />} label="All services" href={more.allHref} onNavigate={onNavigate} />
    </>
  );
}

export function PlaceItems({ places, onNavigate }: { places: Places; onNavigate?: () => void }) {
  return (
    <>
      {places.tabs.map((t) => <NavMenuItem key={t.id} icon={t.icon} label={t.name ?? t.label} href={t.href} current={t.current} onNavigate={onNavigate} />)}
      <NavMenuRule />
      <MoreItems more={places.more} onNavigate={onNavigate} />
    </>
  );
}

export function WorkspaceFace({ space, tile }: { space: SidebarSpace; tile?: boolean }) {
  return tile
    ? <span className="np-ws-tile" aria-hidden>{navInitials(space.name)}<span className="sn-env" data-tone={space.tone} /></span>
    : <><span className="np-ws-dot" aria-hidden><span className="sn-env" data-tone={space.tone} /></span><strong className="np-ws-name">{space.name}</strong></>;
}
