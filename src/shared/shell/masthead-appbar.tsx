"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Divider, Dropdown, Flex, DropdownGroup, DropdownItem, DropdownList, MenuToggle, Nav, NavItem, NavList } from "@patternfly/react-core";
import { useInbox } from "@a/data/os-store";
import type { NavGroup, NavNode } from "@a/data/types";
import { AngleDownIcon, ClusterIcon, ListUlIcon, PlusIcon, ServerIcon, RhUiThumbtackFillIcon as ThumbtackFillIcon, RhUiThumbtackIcon as ThumbtackIcon } from "@shared/pf/pf-icons";
import { pinWatch, usePinLooked, useSidebarSignals, type Signal } from "./sidebar-data";
import { Dot } from "./sidebar-parts";
import { CONSOLE_PAGES, CONSOLE_TABS, resolve, serviceHref, wsHref, type Resolved } from "./model";
import { shell, useShell, type Pin } from "./state";
import { placeIcon } from "./masthead-scope";

type PageTab = { id: string; label: string; href: string; count?: number; group?: NavGroup };

const firstPath = (n: NavNode): string | undefined => (n.kind === "link" ? n.path : n.children.map(firstPath).find((p) => p !== undefined));
const holds = (n: NavNode, id?: string): boolean => !!id && (n.id === id || (n.kind === "group" && n.children.some((c) => holds(c, id))));

function pageTabs(r: Resolved, inboxOpen: number): { tabs: PageTab[]; active?: string } {
  if (r.service) {
    const svc = r.service;
    const tabs = svc.nav.map((n) => ({ id: n.id, label: n.label, href: serviceHref(r.ws, svc.id, firstPath(n) ?? ""), group: n.kind === "group" ? n : undefined }));
    return { tabs, active: svc.nav.find((n) => holds(n, r.pageId))?.id };
  }
  const tabs = CONSOLE_TABS.map((id) => CONSOLE_PAGES.find((p) => p.id === id)!)
    .map((p) => ({ id: p.id, label: p.label, href: wsHref(r.ws, p.path), count: p.id === "inbox" && inboxOpen ? inboxOpen : undefined }));
  return { tabs, active: tabs.some((t) => t.id === r.pageId) ? r.pageId : undefined };
}

function GroupTab({ tab, r, active, signal }: { tab: PageTab; r: Resolved; active: boolean; signal?: Signal }) {
  const [open, set] = useState(false);
  const router = useRouter();
  const g = tab.group!;
  const svc = r.service!;
  const item = (n: NavNode) => n.kind === "link" && (
    <DropdownItem key={n.id} isSelected={n.id === r.pageId} onClick={() => router.push(serviceHref(r.ws, svc.id, n.path))}>{n.label}</DropdownItem>
  );

  const parts: React.ReactNode[] = [];
  let run: NavNode[] = [];
  const flush = () => { if (run.length) { const key = run[0].id; const rows = run; parts.push(<DropdownList key={key}>{rows.map(item)}</DropdownList>); run = []; } };
  for (const c of g.children) {
    if (c.kind === "link") { run.push(c); continue; }
    flush();
    parts.push(<DropdownGroup key={c.id} label={c.label}><DropdownList>{c.children.map(item)}</DropdownList></DropdownGroup>);
  }
  flush();
  return (
    <li className="pf-v6-c-nav__item">
      <Dropdown isOpen={open} onOpenChange={set} onSelect={() => set(false)} className="hcc-nav-menu" popperProps={{ position: "start" }}
        toggle={(ref) => (
          <button ref={ref} type="button" className={`pf-v6-c-nav__link hcc-mh-group${active ? " pf-m-current" : ""}`} aria-haspopup="menu" aria-expanded={open}
            aria-current={active ? "true" : undefined} onClick={() => set(!open)}>
            <span>{tab.label}</span><Dot s={signal} /><AngleDownIcon aria-hidden className="hcc-mh-group-chev" />
          </button>
        )}>
        {parts.map((p, i) => <Fragment key={i}>{i > 0 && <Divider component="li" />}{p}</Fragment>)}
      </Dropdown>
    </li>
  );
}

function PinnedMenu({ r, pathname, signals }: { r: Resolved; pathname: string; signals: ReturnType<typeof useSidebarSignals> }) {
  const [open, set] = useState(false);
  const router = useRouter();
  const { pins } = useShell();
  const looked = usePinLooked();
  const pinned = pins.some((p) => p.href === pathname);
  const off = r.readOnly && !pinned;
  const rows = pins.map((p) => ({ p, fresh: pinWatch(p, signals.live, looked.at(p.href), signals.findings).fresh ?? 0 }));
  const anyNew = rows.some((x) => x.fresh > 0);
  const icon = (p: Pin) => (p.kind === "Cluster" ? <ClusterIcon /> : p.kind === "System" ? <ServerIcon /> : <ListUlIcon />);
  return (
    <Dropdown isOpen={open} onOpenChange={set} onSelect={() => set(false)} className="hcc-nav-menu hcc-mh-pinned-menu" popperProps={{ position: "end" }}
      toggle={(ref) => (
        <MenuToggle ref={ref} variant="secondary" className="hcc-mh-pinned" isExpanded={open} onClick={() => set(!open)} icon={<ThumbtackIcon />}
          aria-label={anyNew ? "Pinned, something new" : "Pinned"}>
          <span className="hcc-mh-pinned-in">Pinned{anyNew && <span className="hcc-sb-dot" aria-hidden />}</span>
        </MenuToggle>
      )}>
      {r.known && (
        <DropdownList>
          <DropdownItem icon={pinned ? <ThumbtackFillIcon /> : <PlusIcon />} isAriaDisabled={off} description={off ? "Not available in a read-only replica" : undefined}
            onClick={() => shell.togglePin({ href: pathname, label: r.title, kind: "Page" })}>{pinned ? "Unpin this page" : "Pin this page"}</DropdownItem>
        </DropdownList>
      )}
      {r.known && rows.length > 0 && <Divider component="li" />}
      {rows.length > 0 && (
        <DropdownGroup label="Pinned">
          <DropdownList>
            {rows.map(({ p, fresh }) => (
              <DropdownItem key={p.href} icon={icon(p)} description={p.kind} isSelected={p.href === pathname}
                onClick={() => { looked.open(p.href); router.push(p.href); }}>
                <span className="hcc-item-row">{p.label}{fresh > 0 && <span className="hcc-mh-pinned-new">{fresh} new</span>}</span>
              </DropdownItem>
            ))}
          </DropdownList>
        </DropdownGroup>
      )}
    </Dropdown>
  );
}

export function MastheadAppBar() {
  const pathname = usePathname();
  const r = resolve(pathname);
  const inboxOpen = useInbox(r.ws).filter((i) => i.state === "open").length;
  const { tabs, active } = pageTabs(r, inboxOpen);
  const sig = useSidebarSignals(r.ws);
  const signals = sig.nav;
  return (
    <div className="hcc-mh-appbar hcc-shell-appbar">
      <Flex alignItems={{ default: "alignItemsCenter" }} gap={{ default: "gapSm" }} flexWrap={{ default: "nowrap" }} flex={{ default: "flexNone" }}
        className="hcc-mh-here pf-v6-u-font-weight-bold pf-v6-u-text-nowrap">
        {placeIcon(r.service ? r.service.id : "console")}
        <span>{r.service ? r.service.shortName : "Console"}</span>
      </Flex>
      <Nav variant="horizontal" className="hcc-mh-nav" aria-label={`${r.service ? r.service.shortName : "Console"} pages`}>
        <NavList>
          {tabs.map((t) => t.group ? <GroupTab key={t.id} tab={t} r={r} active={t.id === active} signal={signals[t.id]} /> : (
            <NavItem key={t.id} itemId={t.id} to={t.href} component={Link} isActive={t.id === active}>
              {[<span key="l">{t.label}</span>, t.count ? <span key="c" className="hcc-mh-count">{t.count}</span> : null]}
            </NavItem>
          ))}
        </NavList>
      </Nav>
      <PinnedMenu r={r} pathname={pathname} signals={sig} />
    </div>
  );
}
