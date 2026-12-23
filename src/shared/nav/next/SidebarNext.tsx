"use client";

import "@shared/nav/console-sidebar.css";
import "./sidebar-next.css";
import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PinPeek, usePinPeek } from "./PinPeek";
import { LayoutGroup, motion } from "motion/react";
import { RedhatLogo } from "@base/components/logos/redhat";
import { GLIDE } from "@shared/transitions";
import { NavMenu, NavTenantPanel, type SidebarNode, type SidebarOrg } from "@shared/nav/ConsoleSidebar";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, Lock, PanelLeftIcon, Pin, PinSolid, Plus, Star } from "@shared/icons";
import { CommandBar } from "@shared/frames/Frames";
import { PlaceItems, WorkspaceFace, type Places } from "@shared/nav/places";
import { Keys } from "@shared/Keys";
import { READ_ONLY_REASON } from "@shared/frames/ReadOnly";

export type Hue = "blue" | "teal" | "green" | "yellow" | "gray" | "orange" | "purple";

export type Signal = { sev: "critical" | "important" | "moderate"; count?: number; label: string };

export type NextLink = { id: string; label: string; href: string; icon: React.ReactNode; current?: boolean; keys?: string; count?: number };
export type NextPlatform = { id: string; name: string; shortName: string; logo: React.ReactNode; href: string; hue: Hue; signal?: Signal };

export type PinPreview = {

  rows?: { label: string; sev?: Signal["sev"] | "low"; note?: string }[];
  more?: number;
  noun?: string;

  health?: { label: string; sev?: Signal["sev"]; lines: string[] };
  action: { label: string; href: string };
};
export type NextPin = {
  href: string; label: string; icon: React.ReactNode; hue?: Hue;

  kind?: string;

  note?: string;
  count?: number; signal?: Signal;

  fresh?: number;
  preview?: PinPreview;
};

export type SidebarNextProps = {
  collapsed: boolean;
  onCollapsedChange: (c: boolean) => void;
  mobile?: boolean;
  width: number;
  onWidthChange?: (w: number, commit: boolean) => void;
  homeHref: string;
  homeLabel: string;
  orgs: SidebarOrg[];
  orgId: string;
  spaceId: string;
  onRecord?: boolean;

  manageHref?: string;

  lead?: { title: string; href: string; sev: "critical" | "important" } | null;
  links: NextLink[];

  groups?: { id: string; label: string; links: NextLink[] }[];

  places?: Places;

  onSearch?: () => void;

  look?: "card" | "plain";

  under?: boolean;
  service: (NextPlatform & { nav: SidebarNode[] }) | null;
  activeId?: string;
  serviceStar?: { on: boolean; onToggle: () => void };

  signals?: Record<string, Signal | undefined>;
  pins: NextPin[];
  currentHref: string;
  isPinned: (href: string) => boolean;
  onPin: (href: string, label: string) => void;
  onUnpin: (href: string) => void;

  onMovePin: (href: string, to: number) => void;

  onOpenPin: (href: string) => void;

  onPinCurrent: () => void;
  user?: { name: string; initials: string; role: string };

  account?: (trigger: React.ReactElement, ctx: { rail: boolean }) => React.ReactNode;

  head?: React.ReactNode;

  foot?: (ctx: { rail: boolean }) => React.ReactNode;
  onNavigate?: () => void;
  rootProps?: { [k: `data-${string}`]: string | boolean | undefined };
};

const MIN = 224;
const MAX = 400;
const leaves = (n: SidebarNode): SidebarNode[] => (n.children ? n.children.flatMap(leaves) : [n]);
const holds = (n: SidebarNode, id?: string) => !!id && leaves(n).some((l) => l.id === id);
const firstHref = (n: SidebarNode) => n.href ?? leaves(n)[0]?.href;

function useOpenSections(serviceId: string | undefined, active: string | null) {
  const key = `hcc.sn.open.${serviceId ?? "console"}`;
  const [open, setOpen] = useState<string[]>(active ? [active] : []);

  const loaded = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let saved: string[] = [];
    try { saved = JSON.parse(localStorage.getItem(key) ?? "[]"); } catch { saved = []; }
    loaded.current = key;
    setOpen(active && !saved.includes(active) ? [...saved, active] : saved);

    setReady(false);
    const f = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per platform
  }, [key]);
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (active && !open.includes(active)) setOpen([...open, active]);
  }
  useEffect(() => { if (loaded.current !== key) return; try { localStorage.setItem(key, JSON.stringify(open)); } catch {  } }, [key, open]);
  const toggle = useCallback((id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id])), []);
  return { open, toggle, set: setOpen, ready };
}

function Dot({ s }: { s?: Signal }) {
  if (!s) return null;
  return <span className="sn-dot" data-sev={s.sev} role="img" aria-label={s.label} title={s.label} />;
}

function Tick({ n }: { n: number }) {
  return <span key={n} className="sn-tick">{n}</span>;
}

function Label({ children, title }: { children: string; title?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [long, setLong] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setLong(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [children]);
  return <span ref={ref} className="sn-label" data-long={long || undefined} title={long ? title ?? children : undefined}>{children}</span>;
}

const Pill = () => <motion.span layoutId="sn-pill" className="sn-pill" aria-hidden transition={GLIDE} />;

function PageRow({ label, href, icon, current, depth = 0, end, keys, pin, onNavigate, rail, above }: {
  label: string; href: string; icon?: React.ReactNode; current?: boolean; depth?: number; end?: React.ReactNode; keys?: string;
  pin?: { on: boolean; toggle: () => void }; onNavigate?: () => void; rail?: boolean;

  above?: boolean;
}) {
  return (
    <div className="sn-row-wrap" data-depth={depth || undefined} data-above={above || undefined}>
      <Link href={href} className="sn-row" aria-current={current ? "page" : undefined} title={rail ? label : undefined} onClick={onNavigate} data-nav>
        {current && <Pill />}
        {icon}
        <Label>{label}</Label>
        {end}
      </Link>
      {!rail && (keys || pin) && (
        <span className="sn-acts">
          {keys && <Keys keys={keys} />}
          {pin && (
            <button type="button" className="sn-act" aria-pressed={pin.on} aria-label={pin.on ? `Unpin ${label}` : `Pin ${label}`} title={pin.on ? "Unpin" : "Pin to the sidebar"} onClick={pin.toggle} tabIndex={-1}>
              {pin.on ? <PinSolid /> : <Pin />}
            </button>
          )}
        </span>
      )}
    </div>
  );
}

export function SidebarNext(p: SidebarNextProps) {
  const { mobile = false, onNavigate } = p;
  const rail = p.collapsed && !mobile;
  const [peek, setPeek] = useState(false);
  const timer = useRef(0);
  const shut = rail && !peek;
  const groupId = useId();
  const scroll = useRef<HTMLElement>(null);
  const root = useRef<HTMLElement>(null);

  const [was, setWas] = useState(shut);
  const [phase, setPhase] = useState<"opening" | "closing" | null>(null);
  if (was !== shut) { setWas(shut); setPhase(shut ? "closing" : "opening"); }
  useEffect(() => {
    if (!phase) return;
    const t = window.setTimeout(() => setPhase(null), phase === "closing" ? 120 : 360);
    return () => window.clearTimeout(t);
  }, [phase]);
  const drawn = shut && phase !== "closing" ? "rail" : "full";

  useEffect(() => { if (!rail) setPeek(false); }, [rail]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const enter = () => { if (!rail || mobile) return; window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setPeek(true), 320); };
  const leave = () => { window.clearTimeout(timer.current); if (peek) timer.current = window.setTimeout(() => setPeek(false), 220); };

  const keepPeek = () => window.clearTimeout(timer.current);

  const org = p.orgs.find((o) => o.id === p.orgId) ?? p.orgs[0];
  const space = org?.spaces.find((s) => s.id === p.spaceId) ?? org?.spaces[0];
  const service = p.service;

  const place = service?.id ?? "";
  const [from, setFrom] = useState(place);
  const [dir, setDir] = useState<"in" | "back" | "over" | undefined>();
  if (from !== place) { setFrom(place); setDir(!from ? "in" : !place ? "back" : "over"); }
  const active = service?.nav.find((n) => n.children && holds(n, p.activeId))?.id ?? null;
  const sections = useOpenSections(service?.id, active);

  useEffect(() => {
    const el = scroll.current;
    if (!el) return;
    const k = "hcc.sn.scroll";
    el.scrollTop = Number(sessionStorage.getItem(k) ?? 0);
    const save = () => sessionStorage.setItem(k, String(el.scrollTop));
    el.addEventListener("scroll", save, { passive: true });
    return () => el.removeEventListener("scroll", save);
  }, []);
  useEffect(() => {
    const t = window.setTimeout(() => scroll.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest" }), 220);
    return () => window.clearTimeout(t);
  }, [p.activeId, service?.id]);

  const [edges, setEdges] = useState({ top: false, bottom: false });
  useEffect(() => {
    const el = scroll.current;
    if (!el) return;
    const on = () => setEdges({ top: el.scrollTop > 2, bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 2 });
    on();
    el.addEventListener("scroll", on, { passive: true });
    const ro = new ResizeObserver(on);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { el.removeEventListener("scroll", on); ro.disconnect(); };
  }, [drawn]);

  const typed = useRef({ s: "", t: 0 });
  const onKeyDown = (e: React.KeyboardEvent) => {
    const nav = scroll.current;
    if (!nav || !(e.target instanceof HTMLElement) || !nav.contains(e.target)) return;
    const rows = [...nav.querySelectorAll<HTMLElement>("[data-nav]")].filter((r) => r.offsetParent);
    const at = rows.indexOf(e.target);
    if (at < 0) return;
    const go = (i: number) => { e.preventDefault(); rows[(i + rows.length) % rows.length]?.focus(); };
    const sec = e.target.closest<HTMLElement>("[data-section]")?.dataset.section;
    if (e.key === "ArrowDown") return go(at + 1);
    if (e.key === "ArrowUp") return go(at - 1);
    if (e.key === "Home") return go(0);
    if (e.key === "End") return go(rows.length - 1);
    if (sec && e.key === "ArrowRight" && !sections.open.includes(sec)) { e.preventDefault(); sections.toggle(sec); return; }
    if (sec && e.key === "ArrowLeft") {
      e.preventDefault();
      const head = nav.querySelector<HTMLElement>(`[data-section="${sec}"] > .sn-sec-head [data-nav]`);
      if (head && head !== e.target) return head.focus();
      if (sections.open.includes(sec)) sections.toggle(sec);
      return;
    }
    if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now();
      typed.current = { s: (now - typed.current.t < 700 ? typed.current.s : "") + e.key.toLowerCase(), t: now };
      const q = typed.current.s;
      const order = [...rows.slice(at + (q.length === 1 ? 1 : 0)), ...rows.slice(0, at + 1)];
      const hit = order.find((r) => r.textContent?.trim().toLowerCase().startsWith(q));
      if (hit) { e.preventDefault(); hit.focus(); }
    }
  };

  const [drag, setDrag] = useState<{ href: string; over: number } | null>(null);
  const peekPin = usePinPeek();

  const readOnly = !!space?.readOnly;
  const pinFor = (href: string, label: string) => (readOnly && !p.isPinned(href) ? undefined : { on: p.isPinned(href), toggle: () => (p.isPinned(href) ? p.onUnpin(href) : p.onPin(href, label)) });

  const brand = (
    <div className="sn-brand">
      <Link href={p.homeHref} className="sn-logo" aria-label={`Red Hat Hybrid Cloud Console, ${p.homeLabel}`} title={drawn === "rail" ? p.homeLabel : undefined} onClick={onNavigate}>
        {drawn === "rail" ? <RedhatLogo title="" /> : <RedhatLogo type="wordmark" title="" />}
      </Link>
      {!mobile && (
        <button type="button" className="sn-icon" aria-label={rail ? "Expand sidebar" : "Collapse sidebar"} title={`${rail ? "Expand" : "Collapse"} sidebar · [`} aria-keyshortcuts="["
          aria-expanded={!rail} onClick={() => { setPeek(false); p.onCollapsedChange(!rail); }}>
          <PanelLeftIcon />
        </button>
      )}
    </div>
  );

  const chip = org && space && (
    <div onPointerDown={keepPeek}>
      <NavMenu wide rail={drawn === "rail"} inline={mobile} label={`Workspace: ${space.name}, in ${org.name}. Change workspace`} className="sn-chip" title={`${org.name} · ${space.name}`} trigger={<>
        <WorkspaceFace space={space} tile={drawn === "rail"} />
        {space.readOnly && <Lock className="sn-faint" aria-label="Read-only" />}
        <ChevronsUpDown className="sn-faint" />
      </>}>
        {() => <NavTenantPanel orgs={p.orgs} orgId={p.orgId} spaceId={p.spaceId} onRecord={p.onRecord} manageHref={p.manageHref} onNavigate={onNavigate} />}
      </NavMenu>
    </div>
  );

  const under = !!p.under && !mobile;

  const star = p.serviceStar && drawn === "full" && (
    <button type="button" className="sn-act sn-star" aria-pressed={p.serviceStar.on} onClick={p.serviceStar.onToggle}
      aria-label={p.serviceStar.on ? `Remove ${service?.shortName} from favorites` : `Add ${service?.shortName} to favorites`} title={p.serviceStar.on ? "In your favorites" : "Add to favorites"}>
      <Star />
    </button>
  );
  const placeHead = service && !p.head && (
    <div className="sn-place sn-swap" key={service.id} onPointerDown={keepPeek}>
      {!under && p.places && <PageRow label="Console" href={p.homeHref} icon={<ChevronLeft />} rail={drawn === "rail"} onNavigate={onNavigate} />}
      {under ? drawn === "full" && <div className="sn-place-row"><p className="sn-place-name"><Label>{service.name}</Label></p>{star}</div> : p.places && (
        <div className="sn-place-row">
          <NavMenu rail={drawn === "rail"} inline={mobile} className="sn-place-name" label={`${service.name}. Change service`} title={service.name}
            trigger={<>{service.logo}<Label>{service.shortName}</Label><ChevronDown className="sn-faint" aria-hidden /></>}>
            {() => <PlaceItems places={p.places!} onNavigate={onNavigate} />}
          </NavMenu>
          {star}
        </div>
      )}
    </div>
  );

  const withServices = !under && !!p.places;
  const pages = withServices ? p.links.filter((l) => l.id !== "services") : p.links;
  const allServices = withServices ? p.links.find((l) => l.id === "services") : undefined;
  const services = withServices ? [...p.places!.tabs.filter((t) => t.id !== "console"), ...p.places!.more.items.filter((t) => t.favorite)] : [];
  const linkRow = (l: NextLink) => (
    <PageRow key={l.id} label={l.label} href={l.href} icon={l.icon} current={l.current} keys={l.keys} rail={drawn === "rail"} onNavigate={onNavigate}
      end={l.count ? <span className="sn-count"><Tick n={l.count} /></span> : undefined} />
  );
  const consoleBlock = !service && (
    <>
      <div className="sn-block sn-swap" role="group" aria-label="Console pages">{pages.map(linkRow)}</div>
      {!under && p.groups?.map((g) => (
        <div key={g.id} className="sn-block sn-swap" role="group" aria-label={g.label}>
          {drawn === "full" && <p className="sn-cap">{g.label}</p>}
          {g.links.map(linkRow)}
        </div>
      ))}
      {withServices && (
        <div className="sn-block sn-swap" role="group" aria-label="Services">
          {drawn === "full" && <p className="sn-cap">Services</p>}
          {services.map((t) => <PageRow key={t.id} label={t.label} href={t.href} icon={t.icon} rail={drawn === "rail"} onNavigate={onNavigate} end={<Dot s={t.signal} />} />)}
          {allServices && linkRow(allServices)}
        </div>
      )}
    </>
  );

  const serviceBlock = service && (
    <div className="sn-block sn-swap" key={service.id} data-hue={service.hue} role="group" aria-label={`${service.name} pages`}>
      {service.nav.map((n, i) => {
        const style = { "--i": i + 1 } as React.CSSProperties;
        if (!n.children) {
          return (
            <div key={n.id} className="sn-in" style={style}>
              <PageRow label={n.label} href={n.href ?? "#"} icon={n.icon} current={n.id === p.activeId} rail={drawn === "rail"} onNavigate={onNavigate}
                end={<Dot s={p.signals?.[n.id]} />} pin={pinFor(n.href ?? "#", n.label)} />
            </div>
          );
        }
        const open = sections.open.includes(n.id) && drawn === "full";
        const holdsPage = holds(n, p.activeId);
        const sig = p.signals?.[n.id];
        return (
          <div key={n.id} className="sn-sec sn-in" data-section={n.id} data-open={open || undefined} data-holds={holdsPage || undefined} style={style}>
            <div className="sn-sec-head sn-row-wrap">
              <Link href={firstHref(n) ?? "#"} className="sn-row" data-nav onClick={() => { if (!open) sections.toggle(n.id); onNavigate?.(); }}
                aria-current={holdsPage && !open ? "true" : undefined} title={drawn === "rail" ? n.label : undefined}>
                {holdsPage && !open && <Pill />}
                {n.icon}
                <Label>{n.label}</Label>
                {!open && <Dot s={sig} />}
              </Link>
              {drawn === "full" && (
                <button type="button" className="sn-chev" aria-expanded={open} aria-label={`${open ? "Fold" : "Unfold"} ${n.label}`} onClick={() => sections.toggle(n.id)} tabIndex={-1}>
                  <ChevronRight />
                </button>
              )}
            </div>
            <div className="sn-sec-body" data-open={open || undefined} inert={!open}>
              <div className="sn-sec-inner">
                {n.children.map((c) => {
                  const href = firstHref(c) ?? "#";
                  const inside = !!c.children && holds(c, p.activeId);

                  return (
                    <div key={c.id} className="sn-nest" role={inside ? "group" : undefined} aria-label={inside ? c.label : undefined}>
                      <PageRow depth={1} above={inside} label={c.label} href={href} current={open && c.id === p.activeId} onNavigate={onNavigate}
                        end={p.signals?.[c.id] ? <Dot s={p.signals[c.id]} /> : undefined} pin={inside ? undefined : pinFor(href, c.label)} />
                      {inside && leaves(c).map((l) => (
                        <PageRow key={l.id} depth={2} label={l.label} href={l.href ?? "#"} current={open && l.id === p.activeId} onNavigate={onNavigate} end={<Dot s={p.signals?.[l.id]} />} pin={pinFor(l.href ?? "#", l.label)} />
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const [allPins, setAllPins] = useState(false);
  const TOP = 5;
  const shown = allPins ? p.pins : p.pins.slice(0, TOP);
  const herePinned = p.isPinned(p.currentHref);
  const pinsBlock = drawn === "full" && (
    <div className="sn-block" role="group" aria-label={`Pinned, ${p.pins.length}`}>
      <div className="sn-cap-row">
        <p className="sn-cap">Pinned</p>
        <button type="button" className="sn-act sn-cap-act" aria-pressed={herePinned} onClick={readOnly && !herePinned ? undefined : p.onPinCurrent}
          aria-disabled={(readOnly && !herePinned) || undefined} data-off={(readOnly && !herePinned) || undefined}
          aria-label={herePinned ? "Unpin this page" : readOnly ? `Add pin. ${READ_ONLY_REASON}` : "Add pin"} title={herePinned ? "Unpin this page" : readOnly ? READ_ONLY_REASON : "Add pin: pin this page"}>
          {herePinned ? <PinSolid /> : <Plus />}
        </button>
      </div>
      {p.pins.length === 0 && <p className="sn-empty">Use the plus to pin this page, or the pin on any row, and it is watched here.</p>}
      <ul className="sn-pins" onDragOver={(e) => { if (drag) e.preventDefault(); }}>
        {shown.map((pin, i) => (
          <li key={pin.href} className="sn-row-wrap" draggable={!mobile}
            data-drag={drag?.href === pin.href || undefined} data-over={drag && drag.over === i && drag.href !== pin.href ? true : undefined}
            onDragStart={(e) => { peekPin.close(); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", pin.href); setDrag({ href: pin.href, over: i }); }}
            onDragEnter={() => drag && setDrag({ ...drag, over: i })}
            onDragEnd={() => setDrag(null)}
            onDrop={(e) => { e.preventDefault(); if (drag) p.onMovePin(drag.href, i); setDrag(null); }}
            onPointerEnter={(e) => { if (e.pointerType !== "touch" && !drag) peekPin.show(e.currentTarget, pin); }}
            onPointerLeave={peekPin.hide}>
            <Link href={pin.href} className="sn-row" data-nav aria-current={pin.href === p.currentHref ? "page" : undefined}
              onClick={() => { peekPin.close(); p.onOpenPin(pin.href); onNavigate?.(); }}
              onFocus={(e) => { if (e.currentTarget.matches(":focus-visible") && !drag) peekPin.show(e.currentTarget.parentElement!, pin, 200); }}
              onBlur={peekPin.hide}
              aria-description={[pin.kind, pin.note, pin.fresh ? `${pin.fresh} new since you looked` : ""].filter(Boolean).join(", ")}>
              <span className="sn-pin-icon">{pin.icon}</span>
              <span className="sn-two"><span className="sn-two-text">{pin.label}</span></span>
              <span className="sn-trail">
                {pin.signal ? <Dot s={pin.signal} /> : pin.fresh ? <span className="sn-new" role="img" aria-label={`${pin.fresh} new`} title={`${pin.fresh} new since you looked`} /> : pin.count != null ? <span className="sn-count"><Tick n={pin.count} /></span> : null}
              </span>
            </Link>
            <span className="sn-acts">
              <button type="button" className="sn-act" aria-label={`Unpin ${pin.label}`} title="Unpin" onClick={() => p.onUnpin(pin.href)} tabIndex={-1}><PinSolid /></button>
            </span>
          </li>
        ))}
      </ul>
      {p.pins.length > TOP && (
        <button type="button" className="sn-more" aria-expanded={allPins} onClick={() => setAllPins(!allPins)}>
          {allPins ? "Show fewer" : `Show all ${p.pins.length}`}
        </button>
      )}
    </div>
  );

  const look = p.look === "plain" && !mobile ? "plain" : undefined;
  const profile = p.account && p.user && p.account(
    <button type="button" className="sn-profile" aria-label={`Account and help: ${p.user.name}`} title={drawn === "rail" ? p.user.name : undefined} onPointerDown={keepPeek}>
      <span className="sn-avatar" aria-hidden>{p.user.initials}</span>
      <span className="sn-who"><span className="sn-name">{p.user.name}</span><span className="sn-role">{p.user.role}</span></span>
      <ChevronsUpDown className="sn-faint" />
    </button>,
    { rail: drawn === "rail" },
  );
  const collapseRow = (
    <button type="button" className="sn-row" aria-label={rail ? "Expand sidebar" : "Collapse sidebar"} title={drawn === "rail" ? `${rail ? "Expand" : "Collapse"} sidebar · [` : undefined}
      aria-keyshortcuts="[" aria-expanded={!rail} onClick={() => { setPeek(false); p.onCollapsedChange(!rail); }}>
      <PanelLeftIcon /><Label>{rail ? "Expand" : "Collapse"}</Label>
    </button>
  );

  return (
    <div className="sn-slot" data-mobile={mobile || undefined} data-under={under || undefined} data-look={look} style={{ width: mobile ? undefined : look === "plain" ? (rail ? "4rem" : `${p.width}px`) : rail ? "4.75rem" : `calc(${p.width}px + 0.75rem)` }}>
      <aside
        ref={root}
        className="cs sn"
        aria-label="Console navigation"
        data-shut={drawn === "rail" || undefined}
        data-phase={phase ?? undefined}
        data-dir={dir}
        data-peek={peek || undefined}
        data-mobile={mobile || undefined}
        data-under={under || undefined}
        data-look={look}
        style={{ width: mobile ? undefined : shut ? "4rem" : `${p.width}px` }}
        onPointerEnter={enter}
        onPointerLeave={leave}
        onKeyDown={onKeyDown}
        {...p.rootProps}
      >
        <LayoutGroup id={groupId}>
          {!under && brand}
          {p.head ? <div className="sn-head">{p.head}</div> : chip}
          {p.onSearch && <div className="sn-search" title={drawn === "rail" ? "Search or ask" : undefined}><CommandBar onOpen={p.onSearch} /></div>}
          {placeHead}
          <nav ref={scroll} className="sn-scroll" aria-label="Pages" data-top={edges.top || undefined} data-bottom={edges.bottom || undefined}>
            <div className="sn-list" data-restoring={!sections.ready || undefined}>
              {consoleBlock}
              {serviceBlock}
              {pinsBlock}
            </div>
          </nav>
          <div className="sn-foot">
            {under ? <>{p.foot?.({ rail: drawn === "rail" })}{collapseRow}</> : <>{p.foot?.({ rail: drawn === "rail" })}{profile}</>}
          </div>
          {p.onWidthChange && !rail && !mobile && <Edge width={p.width} onWidth={p.onWidthChange} onCollapse={() => p.onCollapsedChange(true)} />}
        </LayoutGroup>
      </aside>
      {peekPin.at && <PinPeek at={peekPin.at} onKeep={peekPin.keep} onLeave={peekPin.hide} onGo={(href) => { peekPin.close(); p.onOpenPin(href); onNavigate?.(); }} />}
    </div>
  );
}

function Edge({ width, onWidth, onCollapse }: { width: number; onWidth: (w: number, commit: boolean) => void; onCollapse: () => void }) {
  const drag = useRef<{ x: number; w: number; moved: boolean } | null>(null);
  const clamp = (w: number) => Math.max(MIN, Math.min(MAX, w));
  const memo = useMemo(() => ({ min: MIN, max: MAX }), []);
  return (
    <div role="separator" aria-orientation="vertical" aria-label="Resize sidebar" aria-valuemin={memo.min} aria-valuemax={memo.max} aria-valuenow={width} tabIndex={0}
      title="Drag to resize · click to fold · double-click to reset" className="cs-edge"
      onPointerDown={(e) => { drag.current = { x: e.clientX, w: width, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); document.documentElement.dataset.resizing = "true"; }}
      onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 3) d.moved = true; if (d.moved) onWidth(clamp(d.w + dx), false); }}
      onPointerUp={(e) => { const d = drag.current; drag.current = null; delete document.documentElement.dataset.resizing; if (!d || !d.moved) return onCollapse(); onWidth(clamp(d.w + e.clientX - d.x), true); }}
      onDoubleClick={() => onWidth(256, true)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onWidth(clamp(width - 16), true);
        else if (e.key === "ArrowRight") onWidth(clamp(width + 16), true);
        else if (e.key === "Enter") onCollapse();
        else return;
        e.preventDefault();
      }} />
  );
}
