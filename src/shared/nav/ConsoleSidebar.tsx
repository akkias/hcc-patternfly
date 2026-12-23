"use client";

import "./console-sidebar.css";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LayoutGroup, motion } from "motion/react";
import { RedhatLogo } from "@base/components/logos/redhat";
import { GLIDE } from "@shared/transitions";
import { PinPeek, usePinPeek } from "@shared/nav/next/PinPeek";
import type { NextPin, Signal } from "@shared/nav/next/SidebarNext";
import { Keys } from "@shared/Keys";
import { KEYS } from "@shared/shortcuts";
import {
  Building, Check, ChevronRight, ChevronsUpDown, CircleHelp, House, LayoutGrid, Lock, PanelLeftIcon, Pin, PinSolid, Plus, Search, Sparkles, Star, X,
} from "@shared/icons";

export type SidebarNode = {
  id: string;
  label: string;

  icon?: React.ReactNode;

  href?: string;
  children?: SidebarNode[];
};

export type SidebarSpace = {
  id: string;
  name: string;

  note?: string;
  readOnly?: boolean;

  href?: string;
  tone?: "blue" | "teal" | "orange" | "purple";
};

export type SidebarOrg = { id: string; name: string; number: string; access: string; spaces: SidebarSpace[] };

export type SidebarServiceLink = { id: string; name: string; shortName: string; logo: React.ReactNode; href: string };
export type SidebarService = SidebarServiceLink & { nav: SidebarNode[] };

export type SidebarLink = {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;

  count?: number;
  current?: boolean;

  keys?: string;
};

export type SidebarStar = {
  href: string; label: string; icon?: React.ReactNode; note?: string;

  watch?: NextPin;
};

export type SidebarMenuSlot =
  | { content: (close: () => void) => React.ReactNode }
  | { wrap: (trigger: React.ReactElement, ctx: { collapsed: boolean; mobile: boolean }) => React.ReactNode };

export type ConsoleSidebarProps = {
  variant?: "side" | "float";

  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;

  mobile?: boolean;

  width?: number;
  onWidthChange?: (width: number, commit: boolean) => void;

  homeHref: string;
  homeLabel?: string;

  orgs: SidebarOrg[];
  orgId: string;
  spaceId: string;

  onRecord?: boolean;

  manageHref?: string;

  onSearch: () => void;
  searchKeys?: string;

  links: SidebarLink[];

  service: SidebarService | null;

  activeId?: string;

  services: SidebarServiceLink[];
  allServicesHref: string;
  allServicesCurrent?: boolean;

  serviceStar?: { on: boolean; onToggle: () => void };

  starred: SidebarStar[];

  currentHref?: string;
  onUnstar?: (href: string) => void;
  starredEmpty?: React.ReactNode;

  signals?: Record<string, Signal | undefined>;

  onOpenStar?: (href: string) => void;

  pills?: { home: SidebarLink; onAsk: () => void; askOpen?: boolean };

  status?: React.ReactNode;

  pinCurrent?: { on: boolean; toggle: () => void;  off?: string };

  help?: SidebarMenuSlot;
  user: { name: string; initials: string };
  account: SidebarMenuSlot;

  onNavigate?: () => void;

  glide?: boolean;

  flyouts?: boolean;

  under?: boolean;

  hideSearch?: boolean;

  profileNote?: string;

  rootProps?: { [k: `data-${string}`]: string | boolean | undefined };
};

const DEFAULT_WIDTH = 256;
const MIN = 208;
const MAX = 400;

const short = (name: string, shortName: string, max: number) => (name.length > max ? shortName : name);
export const navInitials = (s: string) => s.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || s.slice(0, 1).toUpperCase();
const leaves = (n: SidebarNode): SidebarNode[] => (n.children ? n.children.flatMap(leaves) : [n]);
const holds = (n: SidebarNode, id?: string) => !!id && leaves(n).some((l) => l.id === id);

type Place = "below" | "up";
const CloseContext = createContext<() => void>(() => {});

export function NavMenu({ label, className, trigger, children, place = "below", rail = false, inline = false, wide, align = "start", title }: {
  label: string; className: string; trigger: React.ReactNode; children: (close: () => void) => React.ReactNode;
  place?: Place; rail?: boolean; inline?: boolean; wide?: boolean;

  align?: "start" | "end";

  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<React.CSSProperties | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const fromKeys = useRef(false);
  const id = useId();
  const inside = (t: EventTarget | null) => t instanceof Node && (!!box.current?.contains(t) || !!panel.current?.contains(t));

  const [leaving, setLeaving] = useState<React.CSSProperties | null>(null);
  const posRef = useRef(pos);
  posRef.current = pos;
  const leaveTimer = useRef(0);
  const close = (focus = true) => {
    const at = posRef.current;
    setOpen(false);
    setPos(null);
    if (at) {
      setLeaving(at);
      window.clearTimeout(leaveTimer.current);
      leaveTimer.current = window.setTimeout(() => setLeaving(null), 150);
    }
    if (focus) button.current?.focus();
  };
  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);

  useLayoutEffect(() => {
    if (!open) return;
    const place_ = () => {
      const b = button.current?.getBoundingClientRect();
      const p = panel.current?.getBoundingClientRect();
      if (!b || !p) return;
      const m = 8;
      let left: number, top: number;
      if (rail) {
        left = b.right + 8;
        top = place === "up" ? b.bottom - p.height : b.top;
      } else {
        left = align === "end" ? b.right - p.width : b.left;
        top = place === "up" ? b.top - 4 - p.height : b.bottom + 4;
      }
      left = Math.max(m, Math.min(left, window.innerWidth - p.width - m));
      top = Math.max(m, Math.min(top, window.innerHeight - p.height - m));
      setPos({ left, top });
    };
    place_();
    window.addEventListener("resize", place_);
    return () => window.removeEventListener("resize", place_);
  }, [open, rail, place, align]);

  useEffect(() => {
    if (!pos || !fromKeys.current) return;
    fromKeys.current = false;
    panel.current?.querySelector<HTMLElement>("a, button:not(:disabled), input")?.focus();
  }, [pos]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!inside(e.target)) close(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    const scroll = (e: Event) => { if (!inside(e.target) && e.target instanceof Node && e.target.contains(box.current)) close(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key, true);
    document.addEventListener("scroll", scroll, true);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key, true);
      document.removeEventListener("scroll", scroll, true);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const arrows = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    const all = [...(panel.current?.querySelectorAll<HTMLElement>("a, button:not(:disabled), input") ?? [])];
    if (!all.length) return;
    e.preventDefault();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const next = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : e.key === "ArrowDown" ? at + 1 : at < 0 ? all.length - 1 : at - 1;
    all[(next + all.length) % all.length].focus();
  };

  const origin = rail ? "left" : place === "up" ? "bottom" : align === "end" ? "top-end" : "top";
  const body = open ? (
    <div ref={panel} id={id} className="cs-menu" role="group" aria-label={label} data-wide={wide || undefined} data-origin={origin}
      style={pos ?? { left: 0, top: 0, visibility: "hidden" }}>
      <CloseContext.Provider value={() => close(false)}>{children(() => close())}</CloseContext.Provider>
    </div>
  ) : leaving ? (
    <div aria-hidden inert className="cs-menu" data-state="closed" data-wide={wide || undefined} data-origin={origin} style={leaving}>
      {children(() => {})}
    </div>
  ) : null;
  return (
    <div className="cs-box" ref={box} onKeyDown={open ? arrows : undefined}
      onBlur={(e) => { if (e.relatedTarget && !inside(e.relatedTarget)) close(false); }}>
      <button ref={button} type="button" className={className} title={title ?? (rail ? label : undefined)} aria-label={label} data-menu
        aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={(e) => { if (open) return close(false); fromKeys.current = e.detail === 0; setLeaving(null); setOpen(true); }}
        onKeyDown={(e) => { if (e.key === "ArrowDown" && !open) { e.preventDefault(); fromKeys.current = true; setOpen(true); } }}>
        {trigger}
      </button>
      {body && (inline || typeof document === "undefined" ? body : createPortal(body, document.body))}
    </div>
  );
}

export function NavMenuLabel({ children }: { children: React.ReactNode }) {
  return <p className="cs-label">{children}</p>;
}

export function NavMenuRule() {
  return <hr />;
}

export function NavMenuItem({ icon, label, note, current, end, keys, href, onClick, onNavigate, className, disabledReason }: {
  icon?: React.ReactNode; label: string; note?: string; current?: boolean; end?: React.ReactNode; keys?: string; className?: string;
  href?: string; onClick?: () => void; onNavigate?: () => void;

  disabledReason?: string;
}) {
  const close = useContext(CloseContext);
  const inner = (
    <>
      {icon}
      <span className="cs-grow"><span className="cs-clip">{label}</span>{note && <span className="cs-sub cs-clip">{note}</span>}</span>
      {end}
      {keys && <Keys keys={keys} />}
      {current && <Check className="cs-on" aria-label="Current" />}
    </>
  );
  if (disabledReason) {
    return (
      <button type="button" className={className ? `cs-item ${className}` : "cs-item"} aria-disabled="true">
        {icon}
        <span className="cs-grow"><span className="cs-clip">{label}</span><span className="cs-sub cs-clip">{disabledReason}</span></span>
        {end}
      </button>
    );
  }
  if (href) {
    return (
      <Link href={href} className="cs-item" aria-current={current ? "page" : undefined} onClick={() => { close(); onNavigate?.(); }}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={className ? `cs-item ${className}` : "cs-item"} aria-current={current ? "true" : undefined} onClick={() => { close(); onClick?.(); }}>
      {inner}
    </button>
  );
}

export const workspaceSwitchNote = (onRecord?: boolean) =>
  onRecord ? "Switching opens this record's list in the other workspace." : "Switching keeps you on this page.";

export function NavTenantPanel({ orgs, orgId, spaceId, onRecord, manageHref, onNavigate }: {
  orgs: SidebarOrg[]; orgId: string; spaceId: string; onRecord?: boolean; manageHref?: string; onNavigate?: () => void;
}) {
  const close = useContext(CloseContext);
  const [org, setOrg] = useState(() => orgs.find((o) => o.id === orgId) ?? orgs[0]);
  const [q, setQ] = useState("");
  const list = org.spaces.filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="cs-tenant">
      <div className="cs-tenant-cols">
        <section aria-label="Organizations">
          <p className="cs-label">Organizations</p>
          {orgs.map((o) => (
            <button key={o.id} type="button" className="cs-item" aria-pressed={o.id === org.id} onClick={() => { setOrg(o); setQ(""); }}>
              <span className="cs-tile" data-org><Building /></span>
              <span className="cs-grow"><span className="cs-clip">{o.name}</span><span className="cs-sub cs-clip">{o.access}</span></span>
              <ChevronRight className="cs-faint" />
            </button>
          ))}
        </section>
        <section aria-label={`Workspaces in ${org.name}`}>
          <p className="cs-label">Workspaces in {org.name}</p>
          <label className="cs-field"><Search /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a workspace" aria-label="Find a workspace" /></label>
          {list.map((s) => (
            <NavMenuItem key={s.id} href={s.href} onNavigate={onNavigate}
              disabledReason={s.href ? undefined : "Not available in this demo"}
              icon={<span className="cs-tile" data-tone={s.tone}>{navInitials(s.name)}</span>}
              label={s.name} note={s.note} current={org.id === orgId && s.id === spaceId}
              end={s.readOnly ? <span className="cs-sub cs-lock"><Lock />Read-only</span> : undefined} />
          ))}
          {!list.length && <p className="cs-sub cs-none">No workspace matches.</p>}
        </section>
      </div>
      <footer>
        <span className="cs-sub">Organization ID {org.number}. {org.id === orgId ? workspaceSwitchNote(onRecord) : "A demo organization: its workspaces don't open."}</span>
        {manageHref && <Link href={manageHref} className="cs-btn" onClick={() => { close(); onNavigate?.(); }}>Manage</Link>}
      </footer>
    </div>
  );
}

type RowLook = { glide: boolean; rail: boolean; fly: ((el: HTMLElement, content: React.ReactNode) => void) | null; unfly: () => void };
const LookContext = createContext<RowLook>({ glide: false, rail: false, fly: null, unfly: () => {} });

function Row({ icon, label, end, current, depth, strong, muted, href, onClick, expanded, title, onNavigate, fly, holdsHere }: {
  icon?: React.ReactNode; label: string; end?: React.ReactNode; current?: boolean | "page"; depth?: number; strong?: boolean; muted?: boolean;
  href?: string; onClick?: () => void; expanded?: boolean; title?: string; onNavigate?: () => void;

  holdsHere?: boolean;

  fly?: React.ReactNode;
}) {
  const look = useContext(LookContext);
  const on = current === "page" || current === true;
  const hover = look.fly
    ? {
        onPointerEnter: (e: React.PointerEvent<HTMLElement>) => { if (e.pointerType !== "touch") look.fly!(e.currentTarget, fly ?? <p className="cs-fly-label">{title ?? label}</p>); },
        onPointerLeave: look.unfly,
      }
    : {};
  const common = {
    className: "cs-row",

    title: look.fly ? undefined : title ?? label,
    "data-depth": depth || undefined,
    "data-strong": strong || undefined,
    "data-muted": muted || undefined,
    ...hover,
  };

  const pill = look.glide && (on || holdsHere) && !(depth && look.rail) ? <motion.span layoutId="cs-pill" className="cs-pill" aria-hidden transition={GLIDE} /> : null;
  const inner = <>{pill}{icon}<span className="cs-grow cs-clip">{label}</span>{end}</>;
  if (href) {
    return (
      <Link href={href} {...common} aria-current={on ? "page" : undefined} onClick={() => { look.unfly(); onClick?.(); onNavigate?.(); }}>
        {inner}
      </Link>
    );
  }
  return <button type="button" {...common} aria-expanded={expanded} onClick={() => { look.unfly(); onClick?.(); }}>{inner}</button>;
}

function GroupFly({ node, activeId, onNavigate }: { node: SidebarNode; activeId?: string; onNavigate?: () => void }) {
  return (
    <>
      <NavMenuLabel>{node.label}</NavMenuLabel>
      {node.children!.map((c) => (
        <NavMenuItem key={c.id} label={c.label} href={c.href ?? leaves(c)[0]?.href} current={c.id === activeId || holds(c, activeId)} onNavigate={onNavigate} />
      ))}
    </>
  );
}

function SigMark({ s }: { s?: Signal }) {
  if (!s) return null;
  return <span className="cs-sig-wrap" role="img" aria-label={s.label}><span className="cs-sig" data-sev={s.sev} />{s.count != null && <span className="cs-sig-n">{s.count}</span>}</span>;
}

function ServiceNav({ service, activeId, wake, onNavigate, signals }: { service: SidebarService; activeId?: string; wake: () => void; onNavigate?: () => void; signals?: Record<string, Signal | undefined> }) {
  const look = useContext(LookContext);
  const sig = (n: SidebarNode) => signals?.[n.id] ?? (n.children ? leaves(n).map((l) => signals?.[l.id]).find(Boolean) : undefined);
  const active = service.nav.find((n) => n.children && holds(n, activeId))?.id ?? null;
  const [open, setOpen] = useState<string | null>(active);
  const [was, setWas] = useState(activeId);
  if (was !== activeId) {
    setWas(activeId);
    if (active) setOpen(active);
  }
  return service.nav.map((n, i) =>
    !n.children ? (
      <div key={n.id} className="cs-in" style={{ "--i": i } as React.CSSProperties}>
        <Row icon={n.icon} label={n.label} href={n.href} current={n.id === activeId} onNavigate={onNavigate} end={sig(n) ? <SigMark s={sig(n)} /> : undefined} />
      </div>
    ) : (
      <div key={n.id} className="cs-group cs-in" data-active={active === n.id || undefined} style={{ "--i": i } as React.CSSProperties}>
        <Row icon={n.icon} label={n.label} expanded={open === n.id} end={<>{open !== n.id && <SigMark s={sig(n)} />}<ChevronRight className="cs-chev" /></>} holdsHere={active === n.id && (open !== n.id || look.rail)}
          fly={<GroupFly node={n} activeId={activeId} onNavigate={onNavigate} />}
          onClick={() => { wake(); setOpen(open === n.id ? null : n.id); }} />
        {open === n.id && n.children.map((c) => (
          <Row key={c.id} depth={1} label={c.label} href={c.href ?? leaves(c)[0]?.href} current={c.id === activeId || holds(c, activeId)} onNavigate={onNavigate} end={sig(c) ? <SigMark s={sig(c)} /> : undefined} />
        ))}
      </div>
    ),
  );
}

function SlotMenu({ slot, label, className, trigger, rail, mobile }: { slot: SidebarMenuSlot; label: string; className: string; trigger: React.ReactNode; rail: boolean; mobile: boolean }) {
  if ("wrap" in slot) {
    return <div className="cs-box">{slot.wrap(<button type="button" className={className} aria-label={label} title={rail ? label : undefined}>{trigger}</button>, { collapsed: rail, mobile })}</div>;
  }
  return <NavMenu place="up" rail={rail} inline={mobile} label={label} className={className} trigger={trigger}>{slot.content}</NavMenu>;
}

function useFlyout(enabled: boolean) {
  const [fly, setFly] = useState<{ top: number; left: number; content: React.ReactNode; key: number } | null>(null);
  const timer = useRef(0);
  const n = useRef(0);
  const clear = () => window.clearTimeout(timer.current);
  const show = useCallback((el: HTMLElement, content: React.ReactNode) => {
    clear();
    const r = el.getBoundingClientRect();
    const open = () => setFly({ top: r.top, left: r.right + 12, content, key: ++n.current });

    if (fly) open(); else timer.current = window.setTimeout(open, 90);
  }, [fly]);
  const hide = useCallback(() => { clear(); timer.current = window.setTimeout(() => setFly(null), 160); }, []);
  const keep = () => clear();
  useEffect(() => clear, []);
  return { fly: enabled ? fly : null, show: enabled ? show : null, hide, keep, close: () => { clear(); setFly(null); } };
}

function Flyout({ at, onKeep, onLeave, onClose }: {
  at: { top: number; left: number; content: React.ReactNode; key: number }; onKeep: () => void; onLeave: () => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(at.top);
  useLayoutEffect(() => {
    const h = ref.current?.offsetHeight ?? 0;
    setTop(Math.max(8, Math.min(at.top - 4, window.innerHeight - h - 8)));
  }, [at]);
  return createPortal(
    <div ref={ref} className="cs-menu cs-fly" role="group" style={{ top, left: at.left }} onPointerEnter={onKeep} onPointerLeave={onLeave}>
      <CloseContext.Provider value={onClose}>{at.content}</CloseContext.Provider>
    </div>,
    document.body,
  );
}

export function ConsoleSidebar(p: ConsoleSidebarProps) {
  const { variant = "side", mobile = false, onNavigate, under = false } = p;
  const rail = p.collapsed && !mobile;

  const [wasRail, setWasRail] = useState(rail);
  const [opening, setOpening] = useState(false);
  const [closing, setClosing] = useState(false);
  if (wasRail !== rail) {
    setWasRail(rail);
    setOpening(!rail);
    setClosing(rail && !(typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches));
  }
  useEffect(() => {
    if (!opening) return;
    const t = window.setTimeout(() => setOpening(false), 450);
    return () => window.clearTimeout(t);
  }, [opening]);
  useEffect(() => {
    if (!closing) return;
    const t = window.setTimeout(() => setClosing(false), 150);
    return () => window.clearTimeout(t);
  }, [closing]);
  const shut = rail && !closing;
  const width = p.width ?? DEFAULT_WIDTH;
  const org = p.orgs.find((o) => o.id === p.orgId) ?? p.orgs[0];
  const space = org?.spaces.find((s) => s.id === p.spaceId) ?? org?.spaces[0];
  const toggle = rail ? "Expand sidebar" : "Collapse sidebar";
  const scroll = useRef<HTMLElement>(null);
  const pillGroup = useId();
  const flyout = useFlyout(!!p.flyouts && rail);
  const look = useMemo<RowLook>(() => ({ glide: !!p.glide, rail, fly: flyout.show, unfly: flyout.hide }), [p.glide, rail, flyout.show, flyout.hide]);

  useEffect(() => {
    const t = window.setTimeout(() => scroll.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest" }), 200);
    return () => window.clearTimeout(t);
  }, [p.activeId, p.service?.id]);

  const service = p.service;
  const collapseButton = !mobile && (
    <button type="button" className={under ? "cs-row" : "cs-icon"} aria-label={toggle} title={look.fly ? undefined : `${toggle} · [`} aria-keyshortcuts="[" aria-expanded={!rail} onClick={() => p.onCollapsedChange(!rail)}
      onPointerEnter={under && look.fly ? (e) => look.fly!(e.currentTarget, <p className="cs-fly-label">{toggle} <Keys keys={KEYS.sidebar} /></p>) : undefined} onPointerLeave={under ? look.unfly : undefined}>
      <PanelLeftIcon />{under && <span className="cs-grow cs-clip">Collapse</span>}
    </button>
  );
  const linkRow = (l: SidebarLink) => (
    <Row key={l.id} icon={l.icon} label={l.label} href={l.href} current={l.current} onNavigate={onNavigate}
      title={rail ? [l.label, l.count ? `${l.count}` : "", l.keys ? `· ${l.keys}` : ""].filter(Boolean).join(" ") : l.label}
      fly={<p className="cs-fly-label">{l.label}{l.count ? <span className="cs-count">{l.count}</span> : null}{l.keys ? <Keys keys={l.keys} /> : null}</p>}
      end={l.count ? <span className="cs-count">{l.count}</span> : undefined} />
  );

  const peekPin = usePinPeek();

  const watchEnd = (w?: NextPin) => w && (w.fresh || w.signal || w.count != null) ? (
    <span className="cs-watch-end" title={w.signal ? w.signal.label : [w.fresh ? `${w.fresh} new since you looked` : "", w.count != null ? `${w.count} in the list` : ""].filter(Boolean).join(" · ")}>
      {w.signal ? <span className="cs-sig" data-sev={w.signal.sev} role="img" aria-label={w.signal.label} /> : w.fresh ? <span className="cs-fresh">{w.fresh} new</span> : w.count != null ? <span className="cs-count">{w.count}</span> : null}
    </span>
  ) : undefined;

  const PIN_TOP = 5;
  const [allPins, setAllPins] = useState(false);
  const starredRows = (menu: boolean) => (menu || allPins ? p.starred : p.starred.slice(0, PIN_TOP)).map((s) => (
    <div key={s.href} className="cs-pair"
      onPointerEnter={!menu && s.watch ? (e) => { if (e.pointerType !== "touch") peekPin.show(e.currentTarget, s.watch!); } : undefined}
      onPointerLeave={!menu && s.watch ? peekPin.hide : undefined}
      onClickCapture={() => { peekPin.close(); p.onOpenStar?.(s.href); }}>
      {menu
        ? <NavMenuItem icon={s.icon} label={s.label} note={s.note} href={s.href} current={s.href === p.currentHref} onNavigate={onNavigate} end={watchEnd(s.watch)} />
        : <Row icon={s.icon} label={s.label} title={s.note ? `${s.label} · ${s.note}` : s.label} href={s.href} current={s.href === p.currentHref} onNavigate={onNavigate} end={watchEnd(s.watch)} />}
      {p.onUnstar && (
        <button type="button" className={menu ? "cs-mini" : "cs-x"} aria-label={`Unpin ${s.label}`} title="Unpin" onClick={() => p.onUnstar!(s.href)}><X /></button>
      )}
    </div>
  ));
  const pinPlus = p.pinCurrent && (
    <button type="button" className="cs-mini cs-pin-plus" aria-pressed={p.pinCurrent.on} onClick={p.pinCurrent.off && !p.pinCurrent.on ? undefined : p.pinCurrent.toggle}
      aria-disabled={(!!p.pinCurrent.off && !p.pinCurrent.on) || undefined} data-off={(!!p.pinCurrent.off && !p.pinCurrent.on) || undefined}
      aria-label={p.pinCurrent.on ? "Unpin this page" : p.pinCurrent.off ? `Add pin. ${p.pinCurrent.off}` : "Add pin"} title={p.pinCurrent.on ? "Unpin this page" : p.pinCurrent.off ?? "Add pin: pin this page"}>
      {p.pinCurrent.on ? <PinSolid /> : <Plus />}
    </button>
  );

  return (
    <aside
      className="cs"
      data-opening={opening || undefined}
      aria-label="Console navigation"
      data-variant={variant}
      data-shut={shut || undefined}
      data-closing={closing || undefined}
      data-mobile={mobile || undefined}
      data-glide={p.glide || undefined}
      data-under={under || undefined}
      data-profile={p.profileNote ? true : undefined}
      style={{ width: shut ? "4rem" : `${width}px` }}
      {...p.rootProps}
    >
      <LookContext.Provider value={look}>
      <LayoutGroup id={pillGroup}>
      {!under && (
        <div className="cs-brand">
          <Link href={p.homeHref} className="cs-logo" aria-label={`Red Hat Hybrid Cloud Console, ${p.homeLabel ?? "home"}`} title={shut ? p.homeLabel ?? "Home" : undefined} onClick={onNavigate}>
            {shut ? <RedhatLogo title="" /> : <RedhatLogo type="wordmark" title="" />}
          </Link>
          {collapseButton}
        </div>
      )}

      {org && space && (
        <NavMenu wide rail={rail} inline={mobile} label={`Organization and workspace: ${org.name}, ${space.name}`} className="cs-scope" trigger={<>
          <span className="cs-tile" data-lg data-tone={space.tone}>{navInitials(space.name)}</span>
          <span className="cs-grow"><span className="cs-sub cs-clip">{org.name}</span><span className="cs-clip cs-bold">{space.name}</span></span>
          {space.readOnly && <Lock className="cs-faint" aria-label="Read-only" />}<ChevronsUpDown className="cs-faint" /></>}>
          {() => <NavTenantPanel orgs={p.orgs} orgId={p.orgId} spaceId={p.spaceId} onRecord={p.onRecord} manageHref={p.manageHref} onNavigate={onNavigate} />}
        </NavMenu>
      )}

      {p.pills && !shut && (
        <div className="cs-pills">
          <Link href={p.pills.home.href} className="cs-pill" aria-current={p.pills.home.current ? "page" : undefined} onClick={onNavigate}>
            {p.pills.home.icon}<span className="cs-clip">{p.pills.home.label}</span>
          </Link>
          <button type="button" className="cs-pill cs-pill-ai" aria-pressed={p.pills.askOpen} aria-controls="assistant" onClick={p.pills.onAsk}>
            <Sparkles /><span className="cs-clip">Ask</span>
          </button>
        </div>
      )}

      <nav ref={scroll} className="cs-scroll" aria-label="Pages">
        {!under && !p.hideSearch && (
          <button type="button" className="cs-row" title={rail ? `Search · ${p.searchKeys ?? KEYS.search}` : "Search or run a command"} aria-keyshortcuts="Control+K Meta+K" onClick={p.onSearch}>
            <Search /><span className="cs-grow cs-clip">Search</span><Keys keys={p.searchKeys ?? KEYS.search} />
          </button>
        )}
        {!under && p.links.map(linkRow)}
        {under && !service && (
          <div className="cs-block cs-swap" data-console key="console">
            <p className="cs-label">Console</p>
            {p.links.map((l, i) => <div key={l.id} className="cs-in" style={{ "--i": i } as React.CSSProperties}>{linkRow(l)}</div>)}
            <div className="cs-in" style={{ "--i": p.links.length } as React.CSSProperties}>
              <Row icon={<LayoutGrid />} label="All services" href={p.allServicesHref} current={p.allServicesCurrent} onNavigate={onNavigate} />
            </div>
          </div>
        )}
        {service && under ? (

          <div className="cs-block cs-swap" data-service data-fixed key={service.id}>
            <div className="cs-head cs-in" style={{ "--i": 0 } as React.CSSProperties}>
              <span className="cs-head-logo">{service.logo}</span>
              <span className="cs-grow"><span className="cs-bold">{short(service.name, service.shortName, 40)}</span></span>
              {p.serviceStar && (
                <button type="button" className="cs-mini-star" aria-pressed={p.serviceStar.on} onClick={p.serviceStar.onToggle}
                  aria-label={p.serviceStar.on ? `Remove ${service.shortName} from favorites` : `Add ${service.shortName} to favorites`}
                  title={p.serviceStar.on ? "In your favorites" : "Add to favorites"}>
                  <Star />
                </button>
              )}
            </div>
            <ServiceNav service={service} activeId={p.activeId} wake={() => p.onCollapsedChange(false)} onNavigate={onNavigate} signals={p.signals} />
          </div>
        ) : service ? (
          <div className="cs-block" data-service>
            <NavMenu rail={rail} inline={mobile} label={`Service: ${service.name}. Change service`} className="cs-row" trigger={<>
              {service.logo}<span className="cs-grow cs-clip cs-bold">{short(service.name, service.shortName, 24)}</span><ChevronsUpDown className="cs-faint" /></>}>
              {() => (
                <>
                  <NavMenuLabel>Services</NavMenuLabel>
                  {p.services.map((s) => <NavMenuItem key={s.id} icon={s.logo} label={s.name} href={s.href} current={s.id === service.id} onNavigate={onNavigate} />)}
                  {!p.services.some((s) => s.id === service.id) && <NavMenuItem icon={service.logo} label={service.name} href={service.href} current onNavigate={onNavigate} />}
                  <NavMenuRule />
                  <NavMenuItem icon={<LayoutGrid />} label="All services" href={p.allServicesHref} onNavigate={onNavigate} />
                  <NavMenuItem icon={<House />} label={p.homeLabel ? `Console ${p.homeLabel}` : "Console home"} href={p.homeHref} onNavigate={onNavigate} />
                  {p.serviceStar && (
                    <>
                      <NavMenuRule />
                      <NavMenuItem icon={<Star />} label={p.serviceStar.on ? `Remove ${service.shortName} from favorites` : `Add ${service.shortName} to favorites`} onClick={p.serviceStar.onToggle} />
                    </>
                  )}
                </>
              )}
            </NavMenu>
            <ServiceNav key={service.id} service={service} activeId={p.activeId} wake={() => p.onCollapsedChange(false)} onNavigate={onNavigate} signals={p.signals} />
          </div>
        ) : !under ? (
          <div className="cs-block" data-service>
            <p className="cs-label">Services</p>
            {p.services.map((s) => <Row key={s.id} icon={s.logo} label={short(s.name, s.shortName, 26)} title={s.name} href={s.href} onNavigate={onNavigate} />)}
            <Row icon={<LayoutGrid />} label="All services" href={p.allServicesHref} current={p.allServicesCurrent} onNavigate={onNavigate} />
          </div>
        ) : null}
        {!shut && (
          <div className="cs-block" data-starred role="group" aria-label={`Pinned, ${p.starred.length}`}>
            <p className="cs-label cs-label-row">Pinned{pinPlus}</p>
            {p.starred.length === 0 && <p className="cs-sub cs-empty">{p.starredEmpty ?? "Nothing pinned yet."}</p>}
            {starredRows(false)}
            {p.starred.length > PIN_TOP && (
              <button type="button" className="cs-more" aria-expanded={allPins} onClick={() => setAllPins(!allPins)}>
                {allPins ? "Show fewer" : `Show all ${p.starred.length}`}
              </button>
            )}
          </div>
        )}
      </nav>

      <div className="cs-foot">
        {!shut && p.status}
        {shut && <NavMenu place="up" rail={rail} inline={mobile} label={`Pinned, ${p.starred.length}`} className="cs-row"
          trigger={<><Pin /><span className="cs-grow cs-clip">Pinned</span><span className="cs-count">{p.starred.length}</span></>}>
          {() => (
            <>
              <NavMenuLabel>Pinned</NavMenuLabel>
              {p.starred.length === 0 && <p className="cs-sub cs-empty">{p.starredEmpty ?? "Nothing pinned yet."}</p>}
              {starredRows(true)}
            </>
          )}
        </NavMenu>}
        {under ? <>
          {p.help && <SlotMenu slot={p.help} rail={rail} mobile={mobile} label="Help" className="cs-row" trigger={<><CircleHelp /><span className="cs-grow cs-clip">Help</span></>} />}
          {collapseButton}
        </> : (
          <>
            {p.help && <SlotMenu slot={p.help} rail={rail} mobile={mobile} label="Help" className="cs-row" trigger={<><CircleHelp /><span className="cs-grow cs-clip">Help</span></>} />}
            <SlotMenu slot={p.account} rail={rail} mobile={mobile} label={`Account: ${p.user.name}`} className={p.profileNote ? "cs-row cs-profile" : "cs-row"}
              trigger={p.profileNote
                ? <><span className="cs-avatar" data-lg aria-hidden>{p.user.initials}</span><span className="cs-grow"><span className="cs-clip cs-bold">{p.user.name}</span><span className="cs-sub cs-clip">{p.profileNote}</span></span><ChevronsUpDown className="cs-faint" /></>
                : <><span className="cs-avatar" aria-hidden>{p.user.initials}</span><span className="cs-grow cs-clip">{p.user.name}</span></>} />
          </>
        )}
      </div>

      {p.onWidthChange && !rail && !mobile && <ResizeEdge width={width} onWidth={p.onWidthChange} onCollapse={() => p.onCollapsedChange(true)} />}
      </LayoutGroup>
      </LookContext.Provider>
      {flyout.fly && <Flyout at={flyout.fly} onKeep={flyout.keep} onLeave={flyout.hide} onClose={flyout.close} />}
      {peekPin.at && <PinPeek at={peekPin.at} onKeep={peekPin.keep} onLeave={peekPin.hide} onGo={(href) => { peekPin.close(); p.onOpenStar?.(href); onNavigate?.(); }} />}
    </aside>
  );
}

function ResizeEdge({ width, onWidth, onCollapse }: { width: number; onWidth: (w: number, commit: boolean) => void; onCollapse: () => void }) {
  const drag = useRef<{ x: number; w: number; moved: boolean } | null>(null);
  const clamp = (w: number) => Math.max(MIN, Math.min(MAX, w));
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-valuemin={MIN}
      aria-valuemax={MAX}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize · click to collapse · double-click to reset"
      className="cs-edge"
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, w: width, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
        document.documentElement.dataset.resizing = "true";
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        if (Math.abs(dx) > 3) d.moved = true;
        if (d.moved) onWidth(clamp(d.w + dx), false);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        delete document.documentElement.dataset.resizing;
        if (!d || !d.moved) return onCollapse();
        onWidth(clamp(d.w + e.clientX - d.x), true);
      }}
      onDoubleClick={() => onWidth(DEFAULT_WIDTH, true)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onWidth(clamp(width - 16), true);
        else if (e.key === "ArrowRight") onWidth(clamp(width + 16), true);
        else if (e.key === "Enter") onCollapse();
        else return;
        e.preventDefault();
      }}
    />
  );
}
