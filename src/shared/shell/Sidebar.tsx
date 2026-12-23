"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, Divider, Dropdown, DropdownItem, DropdownList, MenuToggle, Nav, NavExpandable, NavList, PageContext, Tooltip } from "@patternfly/react-core";
import { RedhatLogo } from "@a/components/logos/redhat";
import { toggleFavorite, useFavorites } from "@a/data/stores";
import type { NavGroup, NavNode, ServiceId } from "@a/data/types";
import { Keys } from "@shared/console/ConsoleChrome";
import {
  AngleDownIcon, AngleLeftIcon, AngleRightIcon, BugIcon, HomeIcon, InboxIcon, NetworkIcon, OutlinedStarIcon, PanelLeftIcon, PlayIcon, RocketIcon, ServerIcon,
  ShieldAlertIcon, ShieldCheckIcon, StarIcon, ThLargeIcon, WrenchIcon,
  RhUiThumbtackFillIcon as ThumbtackFillIcon, RhUiThumbtackIcon as ThumbtackIcon,
} from "@shared/pf/pf-icons";
import { CONSOLE_GROUPS, MAIN_PLACES, SHELL_SERVICES, type ConsoleGroupLink, serviceHref, wsHref, type Resolved } from "./model";
import { routePage } from "./page-routes";
import { shell, useShell } from "./state";
import { MoreMenuItems } from "@shared/pf/parts";
import { shellPlaces } from "./masthead-scope";
import { pinWatch, usePinLooked, useSidebarSignals, type Signal } from "./sidebar-data";
import { useBand, useLayoutId } from "./sidebar-media";
import { DataIcon, Dot, Edge, Row, RowText, Section, ServiceIcon } from "./sidebar-parts";
import { PinnedSection } from "./sidebar-pins";
import { ShellWorkspaceMenu } from "./sidebar-workspace";
import { ShellAccountMenu, ShellHelpMenu } from "./sidebar-account";

const GROUP_ICONS: Record<ConsoleGroupLink["icon"], React.ReactNode> = {
  systems: <ServerIcon />, clusters: <NetworkIcon />, runs: <PlayIcon />, recommendations: <ShieldAlertIcon />,
  vulnerabilities: <BugIcon />, compliance: <ShieldCheckIcon />, remediations: <WrenchIcon />,
};

const PEEK_IN = 320;
const PEEK_OUT = 220;

const leaves = (n: NavNode): NavNode[] => (n.kind === "group" ? n.children.flatMap(leaves) : [n]);
const holds = (n: NavNode, id?: string) => !!id && leaves(n).some((l) => l.id === id);
const firstPath = (n: NavNode): string => (n.kind === "link" ? n.path : firstPath(n.children[0]));

function useOpenGroups(service: string, nav: NavNode[], pageId?: string) {
  const key = `hcc-pf-shell.open.${service}`;
  const trail = useCallback(() => {
    const out: string[] = [];
    const walk = (nodes: NavNode[]) => nodes.forEach((n) => { if (n.kind === "group" && holds(n, pageId)) { out.push(n.id); walk(n.children); } });
    walk(nav);
    return out;
  }, [nav, pageId]);
  const [open, setOpen] = useState<string[]>(trail);
  const loaded = useRef<string | null>(null);
  useEffect(() => {
    let saved: string[] = [];
    try { saved = JSON.parse(localStorage.getItem(key) ?? "[]"); } catch { saved = []; }
    loaded.current = key;
    setOpen([...new Set([...saved, ...trail()])]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per service
  }, [key]);
  const [was, setWas] = useState(pageId);
  if (was !== pageId) {
    setWas(pageId);
    const t = trail();
    if (t.some((id) => !open.includes(id))) setOpen([...new Set([...open, ...t])]);
  }
  useEffect(() => { if (loaded.current === key) try { localStorage.setItem(key, JSON.stringify(open)); } catch {  } }, [key, open]);
  const toggle = (id: string, to?: boolean) => setOpen((o) => ((to ?? !o.includes(id)) ? [...new Set([...o, id])] : o.filter((x) => x !== id)));
  return { open, toggle };
}

const ROWS = "[data-row]";
const visible = (el: HTMLElement) => el.offsetParent !== null && !el.closest("[hidden], [inert]");

function useRoving(root: React.RefObject<HTMLElement | null>) {
  const last = useRef<string | null>(null);
  const apply = useCallback(() => {
    const el = root.current;
    if (!el) return;
    el.querySelectorAll<HTMLElement>(".hcc-sb-nav").forEach((list) => {
      const rows = [...list.querySelectorAll<HTMLElement>(ROWS)].filter(visible);
      const chosen = rows.find((r) => r.dataset.row === last.current) ?? rows.find((r) => r.getAttribute("aria-current") === "page") ?? rows[0];
      rows.forEach((r) => { r.tabIndex = r === chosen ? 0 : -1; });
    });
  }, [root]);
  useLayoutEffect(apply);
  return {
    onFocus: (e: React.FocusEvent) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>(ROWS);
      if (row?.dataset.row) last.current = row.dataset.row;
      apply();
    },
  };
}

const typed = { s: "", t: 0 };
function onListKey(e: React.KeyboardEvent) {
  const t = e.target as HTMLElement;
  const row = t.closest<HTMLElement>(ROWS);
  const list = t.closest<HTMLElement>(".hcc-sb-nav");
  if (!row || !list || e.ctrlKey || e.metaKey || e.altKey) return;
  const rows = [...list.querySelectorAll<HTMLElement>(ROWS)].filter(visible);
  const at = rows.indexOf(row);
  const go = (i: number) => { e.preventDefault(); rows[Math.max(0, Math.min(rows.length - 1, i))]?.focus(); };
  const group = row.matches("button[aria-expanded]") && !row.hasAttribute("aria-haspopup");
  const expanded = row.getAttribute("aria-expanded") === "true";
  if (e.key === "ArrowDown") return go(at + 1);
  if (e.key === "ArrowUp") return go(at - 1);
  if (e.key === "Home") return go(0);
  if (e.key === "End") return go(rows.length - 1);

  const fold = () => (row.querySelector<HTMLElement>(".pf-v6-c-nav__toggle") ?? row).click();
  if (e.key === "ArrowRight" && group) { e.preventDefault(); if (expanded) go(at + 1); else fold(); return; }
  if (e.key === "ArrowLeft") {
    if (group && expanded) { e.preventDefault(); fold(); return; }
    const parent = row.closest(".pf-v6-c-nav__subnav")?.previousElementSibling as HTMLElement | null;
    if (parent?.matches(ROWS)) { e.preventDefault(); parent.focus(); }
    return;
  }
  if (e.key.length === 1 && /\S/.test(e.key) && !e.shiftKey) {
    const now = Date.now();
    typed.s = (now - typed.t < 700 ? typed.s : "") + e.key.toLowerCase();
    typed.t = now;
    const order = [...rows.slice(at + (typed.s.length === 1 ? 1 : 0)), ...rows.slice(0, at + 1)];
    const hit = order.find((r) => r.textContent?.trim().toLowerCase().startsWith(typed.s));
    if (hit) { e.preventDefault(); hit.focus(); }
  }
}

function PageRow({ href, label, icon, current, rail, pin, onNavigate, depth, above, end }: {
  href: string; label: string; icon?: React.ReactNode; current?: boolean; rail: boolean;
  pin?: { on: boolean; toggle: () => void }; onNavigate: () => void;

  depth?: number;

  above?: boolean;
  end?: React.ReactNode;
}) {
  return (
    <li className="pf-v6-c-nav__item hcc-sb-pin hcc-ssb-page" data-depth={depth} data-above={above || undefined}>
      <Link href={href} data-row={href} className={`pf-v6-c-nav__link${current ? " pf-m-current" : ""}`} aria-current={current ? "page" : undefined}
        title={rail ? label : undefined} aria-label={rail ? label : undefined} onClick={onNavigate}>
        {icon && <span className="pf-v6-c-nav__link-icon">{icon}</span>}
        <span className="pf-v6-c-nav__link-text"><RowText label={label}>{end}</RowText></span>
      </Link>
      {pin && !rail && (
        <Button variant="plain" size="sm" className="hcc-sb-act" tabIndex={-1} aria-pressed={pin.on} icon={pin.on ? <ThumbtackFillIcon /> : <ThumbtackIcon />}
          aria-label={pin.on ? `Unpin ${label}` : `Pin ${label}`} title={pin.on ? "Unpin" : "Pin to the sidebar"} onClick={pin.toggle} />
      )}
    </li>
  );
}

function ServiceTree({ r, rail, onNavigate, pinFor, signals }: {
  r: Resolved; rail: boolean; onNavigate: () => void; pinFor: (href: string, label: string) => { on: boolean; toggle: () => void } | undefined;
  signals: Record<string, Signal | undefined>;
}) {
  const router = useRouter();
  const s = r.service!;
  const groups = useOpenGroups(s.id, s.nav, r.pageId);
  const href = (path: string) => serviceHref(r.ws, s.id, path);
  const inner = (c: NavNode): React.ReactNode => {
    const first = href(firstPath(c));
    if (c.kind === "link") {
      return <PageRow key={c.id} href={first} label={c.label} current={c.id === r.pageId} rail={rail} onNavigate={onNavigate}
        end={<Dot s={signals[c.id]} />} pin={pinFor(first, c.label)} />;
    }
    const inside = holds(c, r.pageId);
    return (
      <Fragment key={c.id}>
        <PageRow href={first} label={c.label} above={inside} rail={rail} onNavigate={onNavigate} end={<Dot s={signals[c.id]} />} pin={inside ? undefined : pinFor(first, c.label)} />
        {inside && leaves(c).map((l) => l.kind === "link" && (
          <PageRow key={l.id} depth={2} href={href(l.path)} label={l.label} current={l.id === r.pageId} rail={rail} onNavigate={onNavigate}
            end={<Dot s={signals[l.id]} />} pin={pinFor(href(l.path), l.label)} />
        ))}
      </Fragment>
    );
  };
  const node = (n: NavNode): React.ReactNode => {
    if (n.kind === "link") {
      return <PageRow key={n.id} href={href(n.path)} label={n.label} icon={<DataIcon name={n.icon} />} current={n.id === r.pageId} rail={rail}
        onNavigate={onNavigate} end={<Dot s={signals[n.id]} />} pin={pinFor(href(n.path), n.label)} />;
    }
    const g = n as NavGroup;
    const inside = holds(g, r.pageId);

    if (rail) {
      return <Row key={g.id} rowKey={`grp:${g.id}`} href={href(firstPath(g))} label={g.label} icon={<DataIcon name={g.icon} />} current={inside} rail onNavigate={onNavigate}
        end={<Dot s={signals[g.id]} />} />;
    }
    const open = groups.open.includes(g.id);
    return (
      <NavExpandable key={g.id} title={<RowText label={g.label}>{!open && <Dot s={signals[g.id]} />}</RowText>} icon={<DataIcon name={g.icon} />}
        isExpanded={open} isActive={inside && !open}
        onExpand={(e, v) => {

          if ((e.target as HTMLElement).closest?.(".pf-v6-c-nav__toggle")) { groups.toggle(g.id, v); return; }
          groups.toggle(g.id, true);
          if (!inside) { router.push(href(firstPath(g))); onNavigate(); }
        }}
        className="hcc-ssb-group"
        buttonProps={{ "data-row": `grp:${g.id}` } as React.ButtonHTMLAttributes<HTMLButtonElement>}>
        {g.children.map(inner)}
      </NavExpandable>
    );
  };
  return <NavList>{s.nav.map(node)}</NavList>;
}

function ServiceSwitch({ r, rail, onOpenChange }: { r: Resolved; rail: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const svc = r.service!;
  const { tabs, more } = shellPlaces(r.ws, r.place);
  const set = (o: boolean) => { if (o !== open) { setOpen(o); onOpenChange(o); } };
  return (
    <Dropdown isOpen={open} onOpenChange={set} onSelect={() => set(false)} className="hcc-nav-menu"
      popperProps={{ minWidth: "14rem", appendTo: () => document.body }}
      toggle={(ref) => (
        <MenuToggle ref={ref} variant="plain" className="hcc-ssb-svc" isExpanded={open} onClick={() => set(!open)} data-row="svc"
          aria-label={`${svc.name}. Change service`} title={svc.name}>
          <span className="hcc-ssb-svc-in">
            <span className="hcc-ssb-svc-mark"><ServiceIcon id={svc.id} icon={svc.icon} /></span>
            {!rail && <span className="hcc-sb-label">{svc.shortName}</span>}
            {!rail && <AngleDownIcon aria-hidden className="hcc-ssb-svc-chev" />}
          </span>
        </MenuToggle>
      )}
    >
      <DropdownList>
        {tabs.map((p) => <DropdownItem key={p.id} icon={p.icon} isSelected={p.current} onClick={() => router.push(p.href)}>{p.name ?? p.label}</DropdownItem>)}
      </DropdownList>
      <Divider component="li" />
      <MoreMenuItems more={more} onPick={(h) => router.push(h)} />
    </Dropdown>
  );
}

export function ShellSidebar() {
  const pathname = usePathname() ?? "/";
  const route = routePage(pathname);
  const r = route.r;
  const known = route.kind !== "not-found";
  const ws = r.ws;
  const state = useShell();
  const page = useContext(PageContext);
  const band = useBand();
  const layout = useLayoutId();
  const docked = layout === "sidebar" && band !== "phone";

  const rail = docked && state.folded;

  const { isManagedSidebar, isMobile, isSidebarOpen, onSidebarToggle } = page;
  useLayoutEffect(() => {
    if (docked && band === "mid" && isManagedSidebar && isMobile && !isSidebarOpen) onSidebarToggle();
  }, [docked, band, isManagedSidebar, isMobile, isSidebarOpen, onSidebarToggle]);

  const [dragW, setDragW] = useState<number | null>(null);
  const width = dragW ?? state.width;
  useLayoutEffect(() => {
    const h = document.documentElement;
    h.dataset.hccSb = state.folded ? "rail" : "full";
    h.style.setProperty("--hcc-shell-sb--Width", `${width}px`);
  }, [state.folded, width]);

  const [peek, setPeek] = useState(false);
  const timer = useRef(0);
  const held = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  if (!rail && peek) setPeek(false);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const enter = () => { if (!rail) return; window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setPeek(true), PEEK_IN); };
  const leave = () => {
    window.clearTimeout(timer.current);
    if (held.current > 0 || root.current?.contains(document.activeElement)) return;
    timer.current = window.setTimeout(() => setPeek(false), PEEK_OUT);
  };

  const hold = useCallback((open: boolean) => {
    held.current = Math.max(0, held.current + (open ? 1 : -1));
    if (open) window.clearTimeout(timer.current);
    else if (held.current === 0 && !root.current?.matches(":hover") && !root.current?.contains(document.activeElement)) setPeek(false);
  }, []);

  const roving = useRoving(root);

  const close = () => { window.clearTimeout(timer.current); setPeek(false); };

  const sig = useSidebarSignals(ws);
  const looked = usePinLooked();
  const favorites = useFavorites();
  const readOnly = r.readOnly;
  const isPinned = (href: string) => state.pins.some((p) => p.href === href);
  const pinFor = (href: string, label: string) =>
    readOnly && !isPinned(href) ? undefined : { on: isPinned(href), toggle: () => shell.togglePin({ href, label, kind: r.service?.shortName ?? "Page" }) };

  const place = r.place;
  const [from, setFrom] = useState(place);
  const [dir, setDir] = useState<"in" | "back" | "over" | undefined>();
  if (from !== place) { setFrom(place); setDir(from === "console" ? "in" : place === "console" ? "back" : "over"); }

  useEffect(() => {
    const t = window.setTimeout(() => root.current?.querySelector<HTMLElement>('.hcc-ssb-main [aria-current="page"]')?.scrollIntoView({ block: "nearest" }), 200);
    return () => window.clearTimeout(t);
  }, [pathname]);

  const services = [
    ...SHELL_SERVICES.filter((s) => (MAIN_PLACES as readonly string[]).includes(s.id)),
    ...SHELL_SERVICES.filter((s) => !(MAIN_PLACES as readonly string[]).includes(s.id) && favorites.includes(s.id as ServiceId)),
  ];
  const consoleCurrent = (id: string) => r.place === "console" && r.pageId === id;

  const anyCurrent = known && route.kind !== "components";
  const herePinned = isPinned(pathname);
  const svc = r.service;
  const starred = svc ? favorites.includes(svc.id) : false;
  const shut = rail && !peek;
  const rows = { rail: shut, onNavigate: close };
  const foldLabel = state.folded ? "Expand sidebar" : "Collapse sidebar";

  return (
    <div
      ref={root}
      className="hcc-sb hcc-ssb"
      data-rail={rail || undefined}
      data-peek={(rail && peek) || undefined}
      data-band={band}
      onPointerEnter={(e) => { if (e.pointerType !== "touch") enter(); }}
      onPointerLeave={leave}
      onFocus={(e) => { roving.onFocus(e); if (rail && (e.target as HTMLElement).matches(":focus-visible")) { window.clearTimeout(timer.current); setPeek(true); } }}
      onBlur={(e) => { if (rail && held.current === 0 && !root.current?.contains(e.relatedTarget as Node)) setPeek(false); }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && rail && peek) { e.stopPropagation(); setPeek(false); return; }
        onListKey(e);
      }}
    >
      <div className="hcc-sb-panel">
        <div className="hcc-sb-head">
          <Link href={wsHref(ws)} className="hcc-ssb-brand" aria-label={`Red Hat Hybrid Cloud Console, ${r.wsName} home`} onClick={close}>
            {shut ? <RedhatLogo title="" className="hcc-sb-hat" /> : <RedhatLogo type="wordmark" title="" className="hcc-sb-logo" />}
          </Link>
          {docked && (
            <Tooltip content={<span className="hcc-ssb-tip">{foldLabel}<Keys keys={["["]} /></span>} aria="none" position="right" entryDelay={400} appendTo={() => document.body}>
              <Button variant="plain" size="sm" className="hcc-ssb-fold" icon={<PanelLeftIcon />} aria-label={foldLabel}
                aria-expanded={!state.folded} aria-keyshortcuts="["
                onClick={() => { setPeek(false); shell.toggleFolded(); }} />
            </Tooltip>
          )}
        </div>

        <div className="hcc-sb-ws">
          <ShellWorkspaceMenu ws={ws} rail={shut} onOpenChange={hold} />
        </div>

        <Nav aria-label="Console" className="hcc-nav hcc-sb-nav hcc-ssb-main" data-dir={dir} key={place}>
          {svc ? (
            <>
              <NavList className="hcc-ssb-place">
                <Row href={wsHref(ws)} label="Console" icon={<AngleLeftIcon />} className="hcc-sb-back" describe="Back to the Console's pages" {...rows} rowKey="back" />
              </NavList>
              <div className="hcc-sb-service">
                <ServiceSwitch r={r} rail={shut} onOpenChange={hold} />
                {!shut && (
                  <Button variant="plain" size="sm" className="hcc-sb-star hcc-ssb-star" aria-pressed={starred}
                    aria-label={starred ? `Remove ${svc.shortName} from favourites` : `Add ${svc.shortName} to favourites`} title={starred ? "In your favourites" : "Add to favourites"}
                    icon={starred ? <StarIcon /> : <OutlinedStarIcon />} onClick={() => toggleFavorite(svc.id)} />
                )}
              </div>
              <ServiceTree r={r} rail={shut} onNavigate={close} pinFor={pinFor} signals={sig.nav} />
            </>
          ) : (
            <>
              <NavList>
                <Row href={wsHref(ws)} label="Home" icon={<HomeIcon />} current={consoleCurrent("home")} {...rows} />
                <Row href={wsHref(ws, "inbox")} label="Inbox" icon={<InboxIcon />} current={consoleCurrent("inbox")} {...rows}
                  describe={sig.inbox ? `${sig.inbox} open` : undefined}
                  end={sig.inbox > 0 ? <span className="hcc-sb-count" aria-hidden>{sig.inbox > 99 ? "99+" : sig.inbox}</span> : undefined} />
                <Row href={wsHref(ws, "get-started")} label="Get started" icon={<RocketIcon />} current={consoleCurrent("get-started")} {...rows} />
              </NavList>
              {CONSOLE_GROUPS.map((g) => (
                <Section key={g.id} title={g.label}>
                  {g.links.map((l) => {
                    const href = wsHref(ws, l.path);
                    return <Row key={l.id} href={href} label={l.label} icon={GROUP_ICONS[l.icon]} current={pathname === href} {...rows} />;
                  })}
                </Section>
              ))}
              <Section title="Services">
                {services.map((s) => (
                  <Row key={s.id} href={serviceHref(ws, s.id)} label={s.shortName} icon={<ServiceIcon id={s.id} icon={s.icon} />} {...rows}
                    describe={sig.services[s.id]?.label}
                    end={<><Dot s={sig.services[s.id]} /><AngleRightIcon className="hcc-sb-go" aria-hidden /></>} />
                ))}
                <Row href={wsHref(ws, "services")} label="All services" icon={<ThLargeIcon />} current={consoleCurrent("services")} {...rows} />
              </Section>
            </>
          )}
          {!shut && <PinnedSection pins={state.pins} pathname={pathname} rail={shut} live={sig.live} readOnly={readOnly}
            watch={(p) => pinWatch(p, sig.live, looked.at(p.href), sig.findings)} onOpen={looked.open}
            anyCurrent={anyCurrent} herePinned={herePinned} canPinHere={known}
            onPinHere={() => shell.togglePin({ href: pathname, label: r.title, kind: route.kind === "record" ? "Record" : r.service ? r.service.shortName : "Page" })} />}
        </Nav>

        <div className="hcc-sb-foot">
          <Nav aria-label="Help" className="hcc-nav hcc-sb-nav">
            <ul className="pf-v6-c-nav__list" role="list">
              <ShellHelpMenu rail={shut} onOpenChange={hold} />
            </ul>
          </Nav>
          <div className="hcc-sb-account"><ShellAccountMenu rail={shut} onOpenChange={hold} /></div>
        </div>
      </div>
      {docked && !state.folded && (
        <Edge width={width} onFold={() => shell.setFolded(true)}
          onWidth={(w, commit) => { if (commit) { setDragW(null); shell.setWidth(w); } else setDragW(w); }} />
      )}
    </div>
  );
}
