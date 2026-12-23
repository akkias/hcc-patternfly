"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Breadcrumb, BreadcrumbItem, Button, Dropdown, DropdownGroup, DropdownItem, DropdownList, MenuToggle, PageToggleButton } from "@patternfly/react-core";
import { flattenNav } from "@a/lib/nav";
import { toast } from "@a/data/os-store";
import { HeaderTip } from "@shared/console/HeaderAction";
import { SearchBar } from "@shared/console/ConsoleChrome";
import { LiveTaskCenter } from "@shared/console/ContextBar";
import { AngleDownIcon, PanelLeftIcon, RhUiThumbtackFillIcon as ThumbtackFillIcon, RhUiThumbtackIcon as ThumbtackIcon } from "@shared/pf/pf-icons";
import { openShell } from "./events";
import { serviceHref, wsHref, type Resolved } from "./model";
import { routePage } from "./page-routes";
import { shell, useShell } from "./state";
import { AskToggle, InboxBell, MastheadSearchIcon } from "./masthead-tools";
import { useBand } from "./sidebar-media";
import { ServiceIcon } from "./sidebar-parts";

export { AskDock } from "./context-ask";

type CrumbMenu = { label: string; items: { id: string; label: string; href: string; current: boolean }[] };
type PathCrumb = { label: string; href?: string; svc?: boolean; menu?: CrumbMenu };

function pathCrumbs(r: Resolved, record: boolean): PathCrumb[] {
  const s = r.service;
  if (!s) return [{ label: r.crumbs[r.crumbs.length - 1]?.label ?? r.title }];
  const first: PathCrumb = { label: s.shortName, href: serviceHref(r.ws, s.id), svc: true };
  if (!r.known && !record) return [first, { label: r.title }];
  const flat = flattenNav(s.nav);
  const key = (t: { id: string }[]) => t.map((g) => g.id).join("/");
  const me = flat.find((e) => e.leaf.id === r.pageId);
  const beside = me ? flat.filter((e) => key(e.trail) === key(me.trail)) : [];
  const menu = (label: string): CrumbMenu | undefined => beside.length > 1
    ? { label, items: beside.map((e) => ({ id: e.leaf.id, label: e.leaf.label, href: serviceHref(r.ws, s.id, e.leaf.path), current: e.leaf.id === r.pageId })) }
    : undefined;
  if (r.crumbs.length <= 1) return [first, { label: "Overview", menu: menu(s.shortName) }];
  const leafIndex = record ? r.crumbs.length - 2 : r.crumbs.length - 1;
  return [first, ...r.crumbs.slice(1).map((c, i) => ({ label: c.label, href: c.href, menu: i + 1 === leafIndex ? menu(r.crumbs[i]?.label ?? s.shortName) : undefined }))];
}

function CrumbSwitch({ crumb, current }: { crumb: PathCrumb; current: boolean }) {
  const [open, set] = useState(false);
  const router = useRouter();
  const menu = crumb.menu!;
  return (
    <Dropdown isOpen={open} onOpenChange={set} onSelect={() => set(false)} className="hcc-nav-menu hcc-crumb-list" popperProps={{ position: "start" }}
      toggle={(ref) => (
        <MenuToggle ref={ref} variant="plain" className="hcc-crumb hcc-crumb-switch" isExpanded={open} onClick={() => set(!open)}
          aria-current={current ? "page" : undefined} aria-label={`${crumb.label}. Other pages in ${menu.label}`}>
          <span className="hcc-crumb-in"><span className="hcc-crumb-text">{crumb.label}</span><AngleDownIcon aria-hidden className="hcc-crumb-chev" /></span>
        </MenuToggle>
      )}>
      <DropdownGroup label={menu.label}>
        <DropdownList>
          {menu.items.map((it) => <DropdownItem key={it.id} isSelected={it.current} onClick={() => router.push(it.href)}>{it.label}</DropdownItem>)}
        </DropdownList>
      </DropdownGroup>
    </Dropdown>
  );
}

export function ShellContextBar() {
  const pathname = usePathname() ?? "/";
  const { kind, r } = routePage(pathname);
  const { folded, askOpen, pins } = useShell();
  const band = useBand();

  const railed = folded && band !== "phone";
  const known = kind !== "not-found";
  const pinned = pins.some((p) => p.href === pathname);
  const pinOff = !pinned && (!known || r.readOnly);
  const pinLabel = pinned ? "Unpin this page" : !known ? "This page can't be pinned" : r.readOnly ? "This workspace is read-only, so it takes no new pins" : "Pin this page";
  const togglePin = () => {
    shell.togglePin({ href: pathname, label: r.title, kind: kind === "record" ? "Record" : r.service ? r.service.shortName : "Page" });
    toast({ title: pinned ? `Unpinned ${r.title}` : `Pinned ${r.title} to the sidebar` });
  };
  const crumbs: PathCrumb[] = [
    ...(railed ? [{ label: r.wsName, href: wsHref(r.ws) }] : []),
    ...pathCrumbs(r, kind === "record"),
  ];
  return (
    <header className="hcc-cb hcc-shell-ctx sticky" aria-label="Page tools">
      <div className="hcc-cb-start">
        <span className="hcc-cb-menu">
          <HeaderTip content="Open the sidebar"><PageToggleButton variant="plain" className="hcc-hdr-action" aria-label="Open the sidebar" icon={<PanelLeftIcon />} /></HeaderTip>
          <span aria-hidden className="hcc-mh-rule" />
        </span>
        <Breadcrumb className="hcc-crumbs" aria-label="You are here">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            const body = c.svc ? <><ServiceIcon id={r.service!.id} icon={r.service!.icon} /><span className="hcc-crumb-text">{c.label}</span></> : <span className="hcc-crumb-text">{c.label}</span>;
            if (c.menu) return <BreadcrumbItem key={`${i}:${c.label}`} isDropdown isActive={last} data-current={last || undefined}><CrumbSwitch crumb={c} current={last} /></BreadcrumbItem>;
            return (
              <BreadcrumbItem key={`${i}:${c.label}`} isActive={last} data-current={last || undefined}
                render={!last && c.href ? ({ className, ariaCurrent }) => <Link href={c.href!} className={`${className} hcc-crumb`} aria-current={ariaCurrent}>{body}</Link> : undefined}>
                {last || !c.href ? <span className="hcc-crumb" aria-current={last ? "page" : undefined}>{body}</span> : undefined}
              </BreadcrumbItem>
            );
          })}
        </Breadcrumb>
        <HeaderTip content={pinLabel}>
          <Button variant="plain" className="hcc-cb-pin hcc-hdr-action" aria-pressed={pinned} aria-label={pinLabel} isAriaDisabled={pinOff}
            icon={pinned ? <ThumbtackFillIcon /> : <ThumbtackIcon />} onClick={pinOff ? undefined : togglePin} />
        </HeaderTip>
      </div>
      {<div className="hcc-cb-mid"><div className="hcc-searchbar-wrap"><SearchBar onOpen={(query) => openShell("command-center", { query })} /></div></div>}
      <div className="hcc-cb-end">
        <span className="hcc-cb-search-icon"><MastheadSearchIcon /></span>
        <LiveTaskCenter ws={r.ws} />
        <InboxBell />
        <AskToggle />
      </div>
    </header>
  );
}
