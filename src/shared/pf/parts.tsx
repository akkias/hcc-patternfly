"use client";

import "@patternfly/react-core/dist/styles/base-no-reset.css";

import "@patternfly/patternfly/patternfly-addons.css";
import "./pf-shell.css";
import "./pf-kit.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Badge, Breadcrumb, BreadcrumbItem, Button, Divider, Dropdown, DropdownGroup, DropdownItem, DropdownList, MenuToggle, NavItem,
  NotificationBadge, TextInputGroup, TextInputGroupMain, TextInputGroupUtilities, Tooltip,
} from "@patternfly/react-core";
import {
  BugIcon, CheckCircleIcon, CogIcon, DesktopIcon, ExternalLinkAltIcon, FileAltIcon, HomeIcon, InboxIcon, KeyboardIcon, ListIcon,
  NetworkIcon, PlayIcon, QuestionCircleIcon, RocketIcon, SearchIcon, ServerIcon, ShieldAltIcon, ThIcon, ThumbtackIcon, WrenchIcon,
} from "@patternfly/react-icons";
import RhUiAiExperienceIcon from "@patternfly/react-icons/dist/esm/icons/rh-ui-ai-experience-icon";
import type { Signal } from "@shared/nav/next/SidebarNext";
import type { Place, MorePlaces } from "@shared/nav/places";
import type { SidebarNode } from "@shared/nav/ConsoleSidebar";
import { HELP_LINKS } from "@shared/frames/Tools";

export const PAGE_ICON: Record<string, React.ReactNode> = {
  home: <HomeIcon />, inbox: <InboxIcon />, services: <ThIcon />, "get-started": <RocketIcon />, console: <DesktopIcon />,
  systems: <ServerIcon />, clusters: <NetworkIcon />, runs: <PlayIcon />,
  recommendations: <ShieldAltIcon />, vulnerabilities: <BugIcon />, compliance: <CheckCircleIcon />, remediations: <WrenchIcon />,
};

export function pinIcon(href: string, kind?: string) {
  if (kind === "Saved view") return <ListIcon />;
  if (kind === "Cluster") return <NetworkIcon />;
  if (kind === "System") return <ServerIcon />;
  if (/recommendations\/[^/?]+$/.test(href)) return <ShieldAltIcon />;
  return <FileAltIcon />;
}

export function SignalDot({ signal }: { signal?: Signal }) {
  if (!signal) return null;
  return (
    <Tooltip content={signal.label}>
      <span className="pfs-dot" data-sev={signal.sev} role="img" aria-label={signal.label} tabIndex={0} />
    </Tooltip>
  );
}

export function RowEnd({ count, signal, unread }: { count?: number; signal?: Signal; unread?: boolean }) {
  if (!count && !signal) return null;
  return (
    <span className="pfs-end">
      {signal && <SignalDot signal={signal} />}
      {!!count && <Badge isRead={!unread}>{count}</Badge>}
    </span>
  );
}

export function NavRow({ href, label, icon, current, count, signal, unread, onClick }: {
  href: string; label: string; icon?: React.ReactNode; current?: boolean; count?: number; signal?: Signal; unread?: boolean; onClick?: () => void;
}) {
  return (
    <NavItem to={href} component={Link} isActive={current} icon={icon} onClick={onClick}>
      {[<span key="l" className="pfs-label">{label}</span>, <RowEnd key="e" count={count} signal={signal} unread={unread} />]}
    </NavItem>
  );
}

export const containsActive = (n: SidebarNode, activeId?: string): boolean => n.id === activeId || !!n.children?.some((c) => containsActive(c, activeId));

export const firstHref = (n: SidebarNode): string | undefined => n.href ?? n.children?.map(firstHref).find(Boolean);

export function MoreMenuItems({ more, onPick }: { more: MorePlaces; onPick: (href: string) => void }) {
  const item = (p: Place) => <DropdownItem key={p.id} icon={p.icon} isSelected={p.current} onClick={() => onPick(p.href)}>{p.name ?? p.label}</DropdownItem>;
  const fav = more.items.filter((t) => t.favorite);
  const rest = more.items.filter((t) => !t.favorite);
  return (
    <>
      {fav.length > 0 && (<><DropdownGroup label="Favorites" labelHeadingLevel="h3"><DropdownList>{fav.map(item)}</DropdownList></DropdownGroup><Divider component="li" /></>)}
      <DropdownGroup label="More services" labelHeadingLevel="h3"><DropdownList>{rest.map(item)}</DropdownList></DropdownGroup>
      <Divider component="li" />
      <DropdownList><DropdownItem icon={<ThIcon />} onClick={() => onPick(more.allHref)}>All services</DropdownItem></DropdownList>
    </>
  );
}

export function PlaceSelector({ tabs, more, current }: { tabs: Place[]; more: MorePlaces; current: Place }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <Dropdown
      isOpen={open}
      onOpenChange={setOpen}
      onSelect={() => setOpen(false)}
      popperProps={{ width: "trigger", appendTo: () => document.body }}
      toggle={(ref) => (
        <MenuToggle ref={ref} isFullWidth variant="plainText" isExpanded={open} onClick={() => setOpen((o) => !o)} icon={current.icon} aria-label={`Place: ${current.name ?? current.label}. Change place`}>
          {current.name ?? current.label}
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

export function PaletteField({ onOpen, label = "Search or ask" }: { onOpen: () => void; label?: string }) {
  const isMac = typeof navigator !== "undefined" && /Mac/.test(navigator.platform);
  return (
    <TextInputGroup className="pfs-search">
      <TextInputGroupMain
        icon={<SearchIcon />}
        placeholder={label}
        aria-label={`${label}. Opens the command palette`}
        readOnly
        onClick={onOpen}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " " || e.key.length === 1) { e.preventDefault(); onOpen(); } }}
      />
      <TextInputGroupUtilities><kbd className="pfs-kbd">{isMac ? "⌘K" : "Ctrl K"}</kbd></TextInputGroupUtilities>
    </TextInputGroup>
  );
}

export function HelpMenu({ ws, guide, onShortcuts }: { ws: string; guide: { done: number; total: number }; onShortcuts: () => void }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <Dropdown
      isOpen={open}
      onOpenChange={setOpen}
      onSelect={() => setOpen(false)}
      popperProps={{ appendTo: () => document.body, position: "end", minWidth: "16rem" }}
      toggle={(ref) => <MenuToggle ref={ref} variant="plain" isExpanded={open} onClick={() => setOpen((o) => !o)} icon={<QuestionCircleIcon />} aria-label="Help" />}
    >
      <DropdownList>
        <DropdownItem icon={<RocketIcon />} description={guide.done === guide.total ? "All steps done" : `${guide.done} of ${guide.total} steps done`} onClick={() => router.push(`/${ws}/get-started`)}>
          Get started
        </DropdownItem>
        <DropdownItem icon={<KeyboardIcon />} onClick={onShortcuts}>Keyboard shortcuts</DropdownItem>
      </DropdownList>
      <Divider component="li" />
      <DropdownList>
        {HELP_LINKS.map((h) => <DropdownItem key={h.href} to={h.href} isExternalLink icon={<ExternalLinkAltIcon />}>{h.label}</DropdownItem>)}
      </DropdownList>
    </Dropdown>
  );
}

const MODES = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "Same as system" },
] as const;
export type PfMode = (typeof MODES)[number]["id"];

export function Initials({ text }: { text: string }) {
  return <span className="pfs-initials" aria-hidden>{text}</span>;
}

export function AccountMenu({ ws, user, org, mode, onMode, onPreferences, onShortcuts, onReset, onSignOut, placement }: {
  ws: string;
  user: { name: string; initials: string; role: string };
  org: { name: string; orgId: string };
  mode: string; onMode: (m: PfMode) => void;
  onPreferences: () => void; onShortcuts: () => void; onReset: () => void; onSignOut: () => void;
  placement: "sidebar" | "masthead";
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const side = placement === "sidebar";
  return (
    <Dropdown
      isOpen={open}
      onOpenChange={setOpen}
      onSelect={() => setOpen(false)}
      popperProps={{ appendTo: () => document.body, position: side ? "start" : "end", direction: side ? "up" : "down", minWidth: "16rem" }}
      toggle={(ref) => (
        <MenuToggle ref={ref} variant={side ? "plainText" : "plain"} isFullWidth={side} isExpanded={open} onClick={() => setOpen((o) => !o)}
          icon={<Initials text={user.initials} />} aria-label={`Account: ${user.name}`}>
          {side ? <span className="pfs-user"><span>{user.name}</span><small>{user.role}</small></span> : undefined}
        </MenuToggle>
      )}
    >
      <DropdownGroup label={`${user.name} · ${org.name}`} labelHeadingLevel="h3">
        <DropdownList><DropdownItem description={`Organization ${org.orgId}`} isDisabled>{user.role}</DropdownItem></DropdownList>
      </DropdownGroup>
      <Divider component="li" />
      <DropdownList>
        <DropdownItem icon={<CogIcon />} onClick={onPreferences}>Preferences</DropdownItem>
        <DropdownItem icon={<KeyboardIcon />} onClick={onShortcuts}>Keyboard shortcuts</DropdownItem>
        <DropdownItem onClick={() => router.push(`/${ws}/iam`)}>My access</DropdownItem>
        <DropdownItem onClick={() => router.push(`/${ws}/console-settings`)}>Notification settings</DropdownItem>
      </DropdownList>
      <Divider component="li" />
      <DropdownGroup label="Theme" labelHeadingLevel="h3">
        <DropdownList>
          {MODES.map((m) => <DropdownItem key={m.id} isSelected={mode === m.id} onClick={() => onMode(m.id)}>{m.label}</DropdownItem>)}
        </DropdownList>
      </DropdownGroup>
      <Divider component="li" />
      <DropdownList>
        <DropdownItem onClick={onReset}>Reset demo data</DropdownItem>
        <DropdownItem onClick={onSignOut}>Log out</DropdownItem>
      </DropdownList>
    </Dropdown>
  );
}

export function PfBreadcrumb({ service, items, pinned, readOnly, onPin }: {
  service?: { label: string; href: string } | null;
  items: { label: string; href?: string }[];
  pinned: boolean; readOnly: boolean; onPin: () => void;
}) {
  return (
    <div className="pfs-crumbs">
      <Breadcrumb>
        {service && <BreadcrumbItem component={Link} to={service.href}>{service.label}</BreadcrumbItem>}
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return last || !c.href
            ? <BreadcrumbItem key={`${c.label}-${i}`} isActive={last}>{c.label}</BreadcrumbItem>
            : <BreadcrumbItem key={`${c.label}-${i}`} component={Link} to={c.href}>{c.label}</BreadcrumbItem>;
        })}
      </Breadcrumb>
      <Tooltip content={readOnly ? "This workspace is read only" : pinned ? "Unpin this page" : "Pin this page"}>
        <Button variant="plain" size="sm" icon={<ThumbtackIcon />} aria-label={pinned ? "Unpin this page" : "Pin this page"} aria-pressed={pinned}
          isClicked={pinned} isAriaDisabled={readOnly} onClick={onPin} />
      </Tooltip>
    </div>
  );
}

export function Bell({ ws, unread }: { ws: string; unread: number }) {
  const router = useRouter();
  return (
    <NotificationBadge
      variant={unread ? "unread" : "read"}
      count={unread}
      onClick={() => router.push(`/${ws}/inbox?tab=activity`)}
      aria-label={unread ? `Notifications, ${unread} unread. Opens the Inbox's Activity` : "Notifications. Opens the Inbox's Activity"}
    />
  );
}

export function AskButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <Tooltip content="Ask Red Hat (Ctrl J)">
      <Button variant="plain" className="pfs-ask" icon={<RhUiAiExperienceIcon />} aria-label="Ask Red Hat" aria-pressed={open} isClicked={open} onClick={onToggle} id="assistant-trigger" />
    </Tooltip>
  );
}

export type PfPin = { href: string; label: string; kind?: string; count?: number; signal?: Signal; fresh?: number };

export function PinnedMenu({ pins, currentHref, onOpen }: { pins: PfPin[]; currentHref: string; onOpen?: (href: string) => void }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const needs = pins.filter((p) => p.signal || p.fresh).length;
  return (
    <Dropdown
      isOpen={open}
      onOpenChange={setOpen}
      onSelect={() => setOpen(false)}
      popperProps={{ appendTo: () => document.body, position: "end", minWidth: "18rem" }}
      toggle={(ref) => (
        <MenuToggle ref={ref} variant="plainText" isExpanded={open} onClick={() => setOpen((o) => !o)} icon={<ThumbtackIcon />}
          badge={pins.length ? <Badge isRead={!needs}>{pins.length}</Badge> : undefined}>
          Pinned
        </MenuToggle>
      )}
    >
      <DropdownList>
        {pins.length === 0 ? (
          <DropdownItem isDisabled description="Use the pin beside a page's path to watch it here.">Nothing pinned yet</DropdownItem>
        ) : pins.map((p) => (
          <DropdownItem key={p.href} icon={pinIcon(p.href, p.kind)} isSelected={p.href === currentHref} description={p.kind}
            onClick={() => { onOpen?.(p.href); router.push(p.href); }}>
            <span className="pfs-row-inline"><span className="pfs-label">{p.label}</span><RowEnd count={p.count} signal={p.signal} unread={!!p.fresh} /></span>
          </DropdownItem>
        ))}
      </DropdownList>
    </Dropdown>
  );
}

export function useNarrow(query = "(max-width: 991.98px)") {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(query);
    const sync = () => setNarrow(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, [query]);
  return narrow;
}
