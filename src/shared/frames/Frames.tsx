"use client";

import "./frames.css";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { RedhatLogo } from "@shared/logos/redhat";
import { ChevronDown, ChevronsUpDown, Lock, Pin, PinSolid, Plus, Search, Star, WarningCircleSolid, X } from "@shared/icons";
import type { Hue, NextPin, Signal } from "@shared/nav/next/SidebarNext";
import { GLIDE } from "@shared/transitions";
import { Keys } from "@shared/Keys";
import { KEYS } from "@shared/shortcuts";
import {
  NavMenu, NavMenuItem, NavMenuLabel, NavMenuRule, NavTenantPanel,
  type SidebarNode, type SidebarOrg, type SidebarStar,
} from "@shared/nav/ConsoleSidebar";
import { MoreItems, WorkspaceFace, type MorePlaces, type Place } from "@shared/nav/places";

const spring = GLIDE;

export function CommandBar({ onOpen, tone = "light", label = "Search or ask" }: { onOpen: () => void; tone?: "light" | "dark"; label?: string }) {
  return (
    <button type="button" className="fr-cmd" data-tone={tone} onClick={onOpen} aria-keyshortcuts="Control+K Meta+K" aria-label={`${label} (${KEYS.search})`}>
      <Search aria-hidden />
      <span className="fr-cmd-text">{label}</span>
      <Keys keys={KEYS.search} />
    </button>
  );
}

export type PlatformTab = Place;

export function PlatformTabs({ tabs, more, tone = "light", indicator = "pill", onNavigate }: {
  tabs: Place[]; more?: MorePlaces; tone?: "light" | "dark"; indicator?: "line" | "pill"; onNavigate?: () => void;
}) {
  const inMore = more?.items.find((t) => t.current);
  const ind = indicator === "line"
    ? <motion.span layoutId="fr-ind" className="fr-ind-line" transition={spring} aria-hidden />
    : <motion.span layoutId="fr-ind" className="fr-ind-pill" transition={spring} aria-hidden />;
  return (
    <LayoutGroup id={`fr-tabs-${tone}`}>
      <nav className="fr-tabs" aria-label="Places" data-tone={tone} data-indicator={indicator}>
        {tabs.map((t) => (
          <Link key={t.id} href={t.href} className="fr-tab" aria-current={t.current ? "page" : undefined} onClick={onNavigate}>
            {t.current && ind}
            {t.label}
            {t.count ? <span className="fr-count" title={`${t.count} open in the Inbox`}><span className="fr-sr">Inbox: </span>{t.count}</span> : null}
            {t.signal && <span className="fr-sig" data-sev={t.signal.sev} role="img" aria-label={t.signal.label} title={t.signal.label} />}
          </Link>
        ))}
        {more && (
          <NavMenu label={inMore ? `More services: ${inMore.label}` : "More services"} align="start"
            className="fr-tab" trigger={<>
              {inMore && <span data-here-ind>{ind}</span>}
              {inMore ? inMore.label : "More"}
              <ChevronDown className="fr-chev" />
            </>}>
            {() => <MoreItems more={more} onNavigate={onNavigate} />}
          </NavMenu>
        )}
      </nav>
    </LayoutGroup>
  );
}

export function TopBar({ homeHref, homeLabel, leadWidth, compact, tabs, more, onSearch, end }: {
  homeHref: string; homeLabel: string; leadWidth: number | string; tabs: PlatformTab[]; more?: MorePlaces; onSearch: () => void; end: React.ReactNode;

  compact?: boolean;
}) {
  return (
    <header className="fr-top" data-glass-chrome>
      <div className="fr-bar-start">
        <div className="fr-top-lead" style={{ width: leadWidth }}>
          <Link href={homeHref} aria-label={`Red Hat Hybrid Cloud Console, ${homeLabel}`}>{compact ? <RedhatLogo title="" /> : <RedhatLogo type="wordmark" title="" />}</Link>
        </div>
        <PlatformTabs tabs={tabs} more={more} />
      </div>
      <div className="fr-top-mid"><CommandBar onOpen={onSearch} /></div>
      <div className="fr-top-end">{end}</div>
    </header>
  );
}

export function Masthead({ homeHref, homeLabel, orgs, orgId, spaceId, onRecord, manageHref, tabs, more, onSearch, end, lead, tenant, platform, global }: {
  homeHref: string; homeLabel: string; orgs: SidebarOrg[]; orgId: string; spaceId: string; onRecord?: boolean; manageHref?: string;
  tabs: PlatformTab[]; more?: MorePlaces; onSearch: () => void; end: React.ReactNode; lead?: React.ReactNode;

  tenant?: { name: string; logoSrc: string };

  platform?: React.ReactNode;

  global?: boolean;
}) {
  const org = orgs.find((o) => o.id === orgId) ?? orgs[0];
  const space = org?.spaces.find((s) => s.id === spaceId) ?? org?.spaces[0];
  return (

    <header className="fr-mast">
      <div className="fr-bar-start">
      {lead}
      <Link href={homeHref} className="fr-mast-logo" aria-label={`Red Hat Hybrid Cloud Console, ${homeLabel}`}><RedhatLogo type="wordmark" title="" /></Link>
      {tenant && (
        <>
          <span className="fr-mast-rule" aria-hidden />
          {/* eslint-disable-next-line @next/next/no-img-element -- a tenant's uploaded logo, any size or format */}
          <img className="fr-tenant" src={tenant.logoSrc} alt={tenant.name} />
        </>
      )}
      <span className="fr-mast-rule" aria-hidden />
      {org && space && (
        <NavMenu wide label={`Organization and workspace: ${org.name}, ${space.name}`} className="fr-scope" trigger={<>
          <WorkspaceFace space={space} />
          {space.readOnly && <Lock aria-label="Read-only" />}
          <ChevronsUpDown />
        </>}>
          {() => <NavTenantPanel orgs={orgs} orgId={orgId} spaceId={spaceId} onRecord={onRecord} manageHref={manageHref} />}
        </NavMenu>
      )}
      {global ? null : platform ?? (<><span className="fr-mast-rule" aria-hidden /><PlatformTabs tabs={tabs} more={more} /></>)}
      </div>
      <div className="fr-mast-mid">{!platform && !global && <CommandBar onOpen={onSearch} />}</div>
      <div className="fr-mast-end">{end}</div>
    </header>
  );
}

const leaves = (n: SidebarNode): SidebarNode[] => (n.children ? n.children.flatMap(leaves) : [n]);
const holds = (n: SidebarNode, id?: string) => !!id && leaves(n).some((l) => l.id === id);

export type PlatformIdentity = { name: string; logo: React.ReactNode; href: string; note?: string };

export type PlatformWatch = {
  pins: NextPin[];
  here: boolean;
  onPinCurrent: () => void;
  onUnpin: (href: string) => void;
  onOpen: (href: string) => void;

  off?: string;
};

function menuLabel(menu: SidebarNode, group: SidebarNode, leaf: SidebarNode) {
  const same = (menu.children ?? []).flatMap((g) => (g.children ? leaves(g) : [g])).filter((x) => x.label === leaf.label).length;
  return same > 1 ? `${group.label} ${leaf.label.toLowerCase()}` : leaf.label;
}

export function PlatformBar({ platform, environment, nav, activeId, counts, starred, currentHref, onUnstar, starredEmpty, pin, scrollRef, swapKey, hue, signals, lead, watch, start }: {
  platform: PlatformIdentity;
  environment: { name: string; tone?: string; readOnly?: boolean };
  nav: SidebarNode[];
  activeId?: string;

  counts?: Record<string, number | undefined>;
  starred: SidebarStar[]; currentHref: string; onUnstar?: (href: string) => void; starredEmpty?: React.ReactNode;

  pin?: { on: boolean; onToggle: () => void };
  scrollRef: React.RefObject<HTMLElement | null>;

  swapKey: string;

  hue?: Hue;

  signals?: Record<string, Signal | undefined>;

  lead?: { title: string; href: string; sev: "critical" | "important" } | null;

  watch?: PlatformWatch;

  start?: React.ReactNode;
}) {
  const [condensed, setCondensed] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const on = () => setCondensed((c) => (c ? el.scrollTop > 8 : el.scrollTop > 40));
    on();
    el.addEventListener("scroll", on, { passive: true });
    return () => el.removeEventListener("scroll", on);
  }, [scrollRef]);

  const pillsRef = useRef<HTMLDivElement>(null);
  const widths = useRef<Record<string, number>>({});
  const [fit, setFit] = useState(nav.length);
  const [fitKey, setFitKey] = useState(swapKey);
  if (fitKey !== swapKey) { setFitKey(swapKey); setFit(nav.length); }
  useLayoutEffect(() => {
    const box = pillsRef.current;
    if (!box) return;
    const measure = () => {
      let moreW = 0;
      for (const el of Array.from(box.children) as HTMLElement[]) {
        const id = el.dataset.pillId;
        if (id === "__more") moreW = el.offsetWidth;
        else if (id) widths.current[id] = el.offsetWidth;
      }
      const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
      const w = nav.map((n) => widths.current[n.id] ?? 96);
      const all = w.reduce((a, b) => a + b, 0) + gap * Math.max(0, w.length - 1);
      let n = nav.length;
      if (all > box.clientWidth + 1) {
        const room = box.clientWidth - (moreW || 88);
        let used = 0;
        n = 0;
        for (const x of w) { if (used + x + gap > room) break; used += x + gap; n++; }
      }
      setFit((f) => (f === n ? f : n));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  });
  const shown = nav.slice(0, fit);
  const folded = nav.slice(fit);
  const foldedHere = folded.find((n) => (n.children ? holds(n, activeId) : n.id === activeId));

  const pill = <motion.span layoutId="fr-pill" className="fr-ind-pill" transition={spring} aria-hidden />;

  const sigOf = (n: SidebarNode): Signal | undefined => signals?.[n.id] ?? n.children?.flatMap(leaves).map((l) => signals?.[l.id]).find(Boolean);
  const count = (n: SidebarNode | string) => {
    const node = typeof n === "string" ? undefined : n;
    const id = typeof n === "string" ? n : n.id;
    const sig = node && sigOf(node);
    if (sig) return <span className="fr-sig" data-sev={sig.sev} role="img" aria-label={sig.label}>{sig.count ?? null}</span>;
    return counts?.[id] ? <span className="fr-count">{counts[id]}</span> : null;
  };

  void hue;
  return (
    <div className="fr-pbar" data-condensed={condensed || undefined} role="navigation" aria-label={`${platform.name} pages`}>
      {start && <><span className="fr-pstart">{start}</span><span className="fr-prule" aria-hidden /></>}
      <LayoutGroup id="fr-pills">
        <div className="fr-pills fr-pswap" key={swapKey} ref={pillsRef}>
          {shown.map((n, i) => {
            const style = { "--i": i } as React.CSSProperties;
            if (!n.children) {
              const here = n.id === activeId;
              return (
                <Link key={n.id} href={n.href ?? "#"} className="fr-pill" style={style} data-pill-id={n.id} data-here={here || undefined} aria-current={here ? "page" : undefined}>
                  {here && pill}{n.label}{count(n)}
                </Link>
              );
            }
            const here = holds(n, activeId);
            return (
              <div key={n.id} className="cs-box" style={style} data-pill-id={n.id}>
                <NavMenu label={n.label} className="fr-pill" trigger={<>
                  {here && <span data-here-ind>{pill}</span>}
                  {n.label}{count(n)}
                  <ChevronDown className="fr-chev" />
                </>}>
                  {() => (
                    <>
                      {n.children!.map((c, ci) =>
                        c.children ? (
                          <div key={c.id} role="group" aria-label={c.label}>
                            {ci > 0 && <NavMenuRule />}
                            <NavMenuLabel>{c.label}</NavMenuLabel>
                            {leaves(c).map((l) => <NavMenuItem key={l.id} label={menuLabel(n, c, l)} href={l.href} current={l.id === activeId} />)}
                          </div>
                        ) : (
                          <NavMenuItem key={c.id} label={c.label} href={c.href} current={c.id === activeId} />
                        ),
                      )}
                    </>
                  )}
                </NavMenu>
              </div>
            );
          })}
          {folded.length > 0 && (
            <div className="cs-box" data-pill-id="__more">
              <NavMenu label={foldedHere ? `More pages: ${foldedHere.label}` : "More pages"} align="end" className="fr-pill" trigger={<>
                {foldedHere && <span data-here-ind>{pill}</span>}
                {foldedHere ? foldedHere.label : "More"}
                <ChevronDown className="fr-chev" />
              </>}>
                {() => (
                  <>
                    {folded.map((n, ni) =>
                      n.children ? (
                        <div key={n.id} role="group" aria-label={n.label}>
                          {ni > 0 && <NavMenuRule />}
                          <NavMenuLabel>{n.label}</NavMenuLabel>
                          {leaves(n).map((l) => <NavMenuItem key={l.id} label={l.label} href={l.href} current={l.id === activeId} />)}
                        </div>
                      ) : (
                        <NavMenuItem key={n.id} label={n.label} href={n.href} current={n.id === activeId} />
                      ),
                    )}
                  </>
                )}
              </NavMenu>
            </div>
          )}
        </div>
      </LayoutGroup>
      {lead && (
        <Link href={lead.href} className="fr-lead" data-sev={lead.sev} title={lead.title}>
          <WarningCircleSolid aria-hidden /><span className="fr-sr">{lead.sev === "critical" ? "Critical: " : "Important: "}</span>
          <span className="fr-lead-text">{lead.title}</span>
        </Link>
      )}
      {watch ? <PinnedMenu watch={watch} currentHref={currentHref} /> : (

      <NavMenu label={`Starred pages, ${starred.length}`} align="end" className="fr-icon-btn" title="Starred" trigger={<Star />}>
        {() => (
          <>
            {pin && <NavMenuItem icon={<Star />} label={pin.on ? "Remove star from this page" : "Star this page"} onClick={pin.onToggle} />}
            {pin && <NavMenuRule />}
            <NavMenuLabel>Starred</NavMenuLabel>
            {starred.length === 0 && <p className="cs-sub cs-empty">{starredEmpty ?? "Nothing starred yet."}</p>}
            {starred.map((s) => (
              <div key={s.href} className="cs-pair">
                <NavMenuItem icon={s.icon} label={s.label} note={s.note} href={s.href} current={s.href === currentHref} />
                {onUnstar && <button type="button" className="cs-mini" aria-label={`Remove star: ${s.label}`} title="Remove star" onClick={() => onUnstar(s.href)}><X /></button>}
              </div>
            ))}
          </>
        )}
      </NavMenu>
      )}
    </div>
  );
}

function PinnedMenu({ watch, currentHref }: { watch: PlatformWatch; currentHref: string }) {
  const fresh = watch.pins.filter((p) => p.fresh).length;
  const [all, setAll] = useState(false);
  const shown = all ? watch.pins : watch.pins.slice(0, 5);
  return (
    <NavMenu label={`Pinned, ${watch.pins.length}${fresh ? `, ${fresh} changed since you looked` : ""}`} align="end" className="fr-pin-btn" title="Pinned"
      trigger={<>{watch.here ? <PinSolid /> : <Pin />}<span className="fr-pin-label">Pinned</span>{fresh > 0 && <span className="fr-new" aria-hidden />}</>}>
      {(close) => (
        <div className="fr-watch">
          <button type="button" className="cs-item fr-watch-here" aria-pressed={watch.here} aria-disabled={!!watch.off || undefined} data-off={!!watch.off || undefined}
            onClick={() => { if (watch.off) return; close(); watch.onPinCurrent(); }}>
            {watch.here ? <PinSolid /> : <Plus />}
            <span className="cs-grow">{watch.here ? "Unpin this page" : "Pin this page"}{watch.off && <span className="cs-sub">{watch.off}</span>}</span>
          </button>
          <NavMenuRule />
          <NavMenuLabel>Pinned</NavMenuLabel>
          {watch.pins.length === 0 && <p className="cs-sub cs-empty">Pin this page, or any page, and it is watched here.</p>}
          <ul className="fr-watch-list">
            {shown.map((pin) => (
              <li key={pin.href} className="fr-watch-row">
                <Link href={pin.href} className="cs-item" aria-current={pin.href === currentHref ? "page" : undefined} onClick={() => { close(); watch.onOpen(pin.href); }}
                  aria-description={[pin.kind, pin.note, pin.signal?.label, pin.fresh ? `${pin.fresh} new since you looked` : ""].filter(Boolean).join(", ")}>
                  <span className="fr-watch-icon" data-hue={pin.hue}>{pin.icon}</span>
                  <span className="fr-watch-text"><span className="fr-watch-name">{pin.label}</span><span className="cs-sub">{[pin.kind, pin.note].filter(Boolean).join(" · ")}</span></span>
                  <span className="fr-watch-end">
                    {pin.signal ? <span className="fr-sig" data-sev={pin.signal.sev} aria-hidden /> : pin.fresh ? <span className="fr-fresh" aria-hidden>{pin.fresh} new</span> : pin.count != null ? <span className="fr-count">{pin.count}</span> : null}
                  </span>
                </Link>
                <button type="button" className="cs-mini" aria-label={`Unpin ${pin.label}`} title="Unpin" onClick={() => watch.onUnpin(pin.href)}><X /></button>
              </li>
            ))}
          </ul>
          {watch.pins.length > 5 && (
            <button type="button" className="fr-watch-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${watch.pins.length}`}</button>
          )}
        </div>
      )}
    </NavMenu>
  );
}
