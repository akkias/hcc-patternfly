"use client";

import { useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { openShell } from "@shared/shell/events";
import { resolve, wsHref } from "@shared/shell/model";
import { shell } from "@shared/shell/state";
import { GO_PATH } from "@shared/shortcuts";
import { CommandCenter as Center, type CCAction, type CCData, type CCHost } from "@shared/command-center/CommandCenter";
import { ArrowRight, Bell, Dashboard, House, Keyboard, LayoutGrid, MailIn, Moon, Palette, Pin, Rocket, Settings, Sparkles, Sun } from "@shared/icons";
import { KEYS } from "@shared/shortcuts";
import { readAppearance, setAppearance } from "@shared/appearance";
import { Icon } from "@a/components/app/icon";
import { ServiceLogo } from "@a/components/app/service-logo";
import { CLUSTERS, CVES, FINDINGS, JOBS, SYSTEMS } from "@a/data/seed/records";
import { CATEGORY_ORDER, SERVICE_BY_ID, SERVICES, WORKSPACES } from "@a/data/seed/services";
import { inbox, pins, tasks, toast, useInbox, useNow, usePins } from "@a/data/os-store";
import { liveClusterHealth, useLive, useRecents } from "@a/data/stores";
import type { ServiceId } from "@a/data/types";
import { entityHref, entityKeyFromHref } from "@a/lib/lens";
import { hrefFor } from "@a/lib/nav";
import { buildSearchIndex } from "@a/lib/search";

const DATA: CCData = { systems: SYSTEMS, clusters: CLUSTERS, findings: FINDINGS, cves: CVES, jobs: JOBS };
const WS = "production";
const DEFAULT_PAGE_WS = WS;
const SAMPLE_PAGE = { title: "Dashboard", href: `/${WS}`, serviceId: null, kind: "Page" };

const svc = (id?: string | null) => (id ? SERVICE_BY_ID[id as ServiceId] : undefined);
const logo = (id: string) => { const s = svc(id); return s ? <ServiceLogo service={s} /> : null; };
const opens = (title: string, body?: string) => toast({ title, body });

type Live = { ws: string; pathname: string; push: (href: string) => void } | null;

function useActions(live: Live): CCAction[] {
  const ws = live?.ws ?? WS;
  return useMemo(() => {
    const dark = typeof document !== "undefined" && document.documentElement.classList.contains("pf-v6-theme-dark");
    const theme = typeof document !== "undefined" ? readAppearance().theme : "system";
    const go = (label: string, path?: string) => () => (live && path !== undefined ? live.push(`${wsHref(ws)}${path}`) : opens(`Opens ${label}`));
    return [
      { id: "go-home", label: "Go to Home", icon: <House />, keys: KEYS.home, about: "What needs a decision, the state of the estate and recent activity.", keywords: ["home", "start"], run: go("Home", GO_PATH.home) },
      { id: "go-inbox", label: "Go to Inbox", icon: <MailIn />, keys: KEYS.inbox, about: "Everything waiting on you, in one triage list.", keywords: ["triage", "tasks"], run: go("Inbox", GO_PATH.inbox) },
      { id: "notifications", label: "Open Inbox activity", icon: <Bell />, keys: KEYS.notifications, about: "Recent events from every service in this workspace.", keywords: ["alerts", "events", "notifications"], run: go("Inbox activity", GO_PATH.notifications) },
      { id: "go-ops", label: "Go to Operations", icon: <Dashboard />, keys: KEYS.operations, about: "The live state of every system and cluster in this workspace.", keywords: ["status", "health"], run: go("Operations", GO_PATH.operations) },
      { id: "go-start", label: "Get started", icon: <Rocket />, about: "Set-up checklist for the console, with a guide per service.", keywords: ["setup", "onboarding", "register"], run: go("Get started", "/get-started") },
      { id: "go-services", label: "Browse all services", icon: <LayoutGrid />, keys: KEYS.services, about: "The full catalog.", keywords: ["catalog", "products"], run: go("All services", GO_PATH.services) },
      { id: "go-settings", label: "Open preferences", icon: <Settings />, keys: KEYS.preferences, about: "Theme, layout, density and text.", keywords: ["preferences", "settings", "theme", "appearance"], run: live ? () => openShell("preferences") : go("Preferences") },
      { id: "ask", label: "Open Ask", icon: <Sparkles />, keys: KEYS.ask, about: "Ask Red Hat about anything in this workspace.", keywords: ["chat", "ai", "assistant", "help"], run: live ? () => shell.setAsk(true) : () => opens("Ask docks beside the page") },
      { id: "theme", label: dark ? "Switch to light mode" : "Switch to dark mode", icon: dark ? <Sun /> : <Moon />, about: dark ? "Uses light surfaces until you change it." : "Uses dark surfaces until you change it.", keywords: ["theme", "dark", "light", "appearance"], run: () => setAppearance("theme", dark ? "light" : "dark") },
      ...(theme !== "system" ? [{ id: "theme-system", label: "Theme: System", icon: <Palette />, about: "Light or dark with your operating system.", keywords: ["theme", "appearance"], run: () => setAppearance("theme", "system") }] : []),
      { id: "keys", label: "Show keyboard shortcuts", icon: <Keyboard />, keys: KEYS.shortcuts, about: "Every shortcut in one place.", keywords: ["help", "hotkeys"], run: live ? () => openShell("shortcuts") : go("keyboard shortcuts") },
      ...WORKSPACES.filter((w) => w.id !== ws).map((w) => ({ id: `ws-${w.id}`, label: `Switch workspace to ${w.name}`, icon: <ArrowRight />, about: w.description, keywords: ["workspace", "environment"],
        run: live ? () => live.push(`/${w.id}${live.pathname.split("/").slice(2).map((p) => `/${p}`).join("")}`) : go(w.name) })),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws, live?.pathname]);
}

function useHost(open: boolean, live: Live): CCHost {
  const WS = live?.ws ?? DEFAULT_PAGE_WS;
  const r = live ? resolve(live.pathname) : null;
  const PAGE = r && live ? { title: r.title, href: live.pathname, serviceId: r.service?.id ?? null, kind: "Page" } : SAMPLE_PAGE;
  const now = useNow();
  const items = useInbox(WS);
  const recents = useRecents(WS);
  const starred = usePins(WS);
  const liveState = useLive();
  const actions = useActions(live);
  const data = useMemo<CCData>(() => {
    if (!liveState.firedAt) return DATA;
    return { ...DATA, clusters: CLUSTERS.map((c) => { const l = liveClusterHealth(liveState, c.id); return l ? { ...c, health: l.health, healthReason: l.reason } : c; }) };
  }, [liveState]);
  const index = useMemo(() => (open ? buildSearchIndex(WS, FINDINGS) : []), [open, WS]);
  const pathByHref = useMemo(() => {
    const m = new Map<string, string>();
    for (const it of index) {
      if (it.workspace) continue;
      const p = it.group === "Pages" ? `${it.context} › ${it.label}` : it.context.split(" · ")[0];
      if (p) m.set(it.href, p);
    }
    return m;
  }, [index]);
  const where = (href: string, fallback?: string) => pathByHref.get(href) ?? pathByHref.get(href.split("?")[0]) ?? fallback;

  return useMemo<CCHost>(() => ({
    ws: WS,
    workspaces: WORKSPACES.map((w) => ({ id: w.id, name: w.name, description: w.description })),
    page: PAGE,
    data,
    now,
    index: index.map((it) => ({ ...it, icon: <Icon name={it.icon} /> })),
    services: SERVICES.map((s) => ({ id: s.id, name: s.name, shortName: s.shortName, category: s.category, description: s.description, href: hrefFor(WS, s.id), logo: <ServiceLogo service={s} /> })),
    categories: [...CATEGORY_ORDER],
    actions,
    attention: items.filter((i) => i.state === "open").map((i) => ({
      id: i.id, title: i.title, severity: i.severity, resource: i.resource.label, href: `/${WS}${i.action.href}`, why: i.why,
      logo: logo(i.service), acknowledged: i.status === "acknowledged",
      detail: `${svc(i.service)?.shortName ?? "Console"} · ${i.resource.kind} · ${i.changed}`,
    })),
    recents: recents.map((r) => ({ href: r.href, title: r.title, kind: r.kind, icon: logo(r.service ?? "") ?? <House />, path: where(r.href, svc(r.service)?.shortName ?? "Console") })),
    starred: starred.map((p) => ({ href: p.href, title: p.title, kind: p.kind, icon: logo(p.service ?? "") ?? <Pin />, path: where(p.href, svc(p.service)?.shortName ?? "Console") })),
    navigate: (href) => (live ? live.push(href) : opens("Opens this page", href)),
    peek: (e) => opens("Opens a peek", e),
    ask: (text) => { if (live) shell.setAsk(true); else opens("Ask docks beside the page", text ?? "With this page attached"); },
    toast,
    pins: { has: pins.has, toggle: (p) => { const had = pins.has(p.href); pins.toggle({ ...p, service: p.service as ServiceId | null } as Parameters<typeof pins.toggle>[0]); return !had; } },
    tasks: { start: (t) => tasks.start(t), cancel: tasks.cancel },
    openPlanner: () => opens("Opens the remediation planner"),
    inbox: { acknowledge: inbox.acknowledge, done: inbox.done, reopen: inbox.reopen },
    entityOf: entityKeyFromHref,
    hrefOf: (kind, id, w) => entityHref(w ?? WS, kind, id),
    logo,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [now, data, index, actions, items, recents, starred, pathByHref, WS, PAGE.title, PAGE.href, live?.push]);
}

export function CommandCenter({ open, onOpenChange, initialQuery = "", live = false }: { open: boolean; onOpenChange: (o: boolean) => void; initialQuery?: string; live?: boolean }) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const liveCtx = useMemo<Live>(() => (live ? { ws: resolve(pathname).ws, pathname, push: (href: string) => router.push(href) } : null), [live, pathname, router]);
  const host = useHost(open, liveCtx);
  return <Center open={open} onOpenChange={onOpenChange} initial={initialQuery} host={host} />;
}
