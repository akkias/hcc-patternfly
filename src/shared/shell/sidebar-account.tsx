"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Button, Divider, Menu, MenuContainer, MenuContent, MenuGroup, MenuItem, MenuList, MenuToggle } from "@patternfly/react-core";
import { HeaderTip } from "@shared/console/HeaderAction";
import { toast } from "@a/data/os-store";
import { DENSITIES, GLASS_TINTS, readAppearance, setAppearance, SHELLS, THEMES, type AppearanceKey, type AppearanceState } from "@shared/appearance";
import { Keys, keysOf } from "@shared/console/ConsoleChrome";
import { KEYS } from "@shared/shortcuts";
import {
  ArrowsAltVIcon, ArrowUpRightIcon, BellIcon, BookOpenIcon, CogIcon, DesktopIcon, KeyboardIcon, KeyIcon, ListUlIcon, OutlinedQuestionCircleIcon,
  LayerGroupIcon, PaletteIcon, RocketIcon, SignOutAltIcon, UndoIcon,
} from "@shared/pf/pf-icons";
import { live } from "@a/data/stores";
import { usePathname, useRouter } from "next/navigation";
import { CONSOLE_GUIDE } from "@a/data/seed/get-started";
import { useGuideProgress } from "@a/features/get-started/progress";
import { ORG, resolve, serviceHref, wsHref } from "./model";
import { openShell } from "./events";

type Props = { rail?: boolean; onOpenChange?: (open: boolean) => void };

function useMenu(onOpenChange?: (open: boolean) => void) {
  const [open, setOpenState] = useState(false);
  const setOpen = (o: boolean) => { setOpenState(o); onOpenChange?.(o); };
  return { open, setOpen, toggleRef: useRef<HTMLButtonElement>(null), menuRef: useRef<HTMLDivElement>(null) };
}

const HELP_LINKS = [
  { id: "docs", label: "Documentation", href: "https://docs.redhat.com/en/documentation/red_hat_hybrid_cloud_console", Icon: BookOpenIcon },
  { id: "support", label: "Support cases", href: "https://access.redhat.com/support/cases", Icon: OutlinedQuestionCircleIcon },
  { id: "status", label: "Service status", href: "https://status.redhat.com", Icon: DesktopIcon },
  { id: "api", label: "API catalog", href: "https://developers.redhat.com/api-catalog", Icon: ListUlIcon },
] as const;

export function ShellHelpMenu({ rail, onOpenChange, header }: Props & {  header?: boolean }) {
  const m = useMenu(onOpenChange);
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const { ws } = resolve(pathname);
  const g = useGuideProgress(ws, CONSOLE_GUIDE);
  const run = (f: () => void) => { m.setOpen(false); f(); };
  const guideHref = wsHref(ws, "get-started");
  const menu = (
    <Menu ref={m.menuRef} className="hcc-menu hcc-nav-menu hcc-help-menu" onSelect={() => m.setOpen(false)}>
      <MenuContent>
        <MenuList>
          <MenuItem itemId="guide" icon={<RocketIcon />} isSelected={pathname === guideHref}
            description={g.done === g.total ? "All steps done" : `${g.done} of ${g.total} steps done`}
            onClick={() => run(() => router.push(guideHref))}>Get started</MenuItem>
          <MenuItem itemId="keys" icon={<KeyboardIcon />} onClick={() => run(() => openShell("shortcuts"))}><span className="hcc-item-row">Keyboard shortcuts<Keys keys={keysOf(KEYS.shortcuts)} /></span></MenuItem>
        </MenuList>
        <Divider />
        <MenuList>
          {HELP_LINKS.map((h) => (
            <MenuItem key={h.id} itemId={h.id} icon={<h.Icon />} description="Opens in a new tab"
              onClick={() => run(() => window.open(h.href, "_blank", "noopener,noreferrer"))}>
              <span className="hcc-item-row">{h.label}<ArrowUpRightIcon className="hcc-item-end" /></span>
            </MenuItem>
          ))}
        </MenuList>
      </MenuContent>
    </Menu>
  );
  return (
    <MenuContainer isOpen={m.open} onOpenChange={m.setOpen} menu={menu} menuRef={m.menuRef} toggleRef={m.toggleRef}
      popperProps={{ appendTo: () => document.body, direction: header ? "down" : "up", position: header ? "end" : "start", minWidth: "15rem" }}
      toggle={header ? (
        <HeaderTip content="Help">
          <Button ref={m.toggleRef} variant="plain" className="hcc-tool hcc-hdr-action" aria-label="Help" aria-haspopup="menu" aria-expanded={m.open} icon={<OutlinedQuestionCircleIcon />} onClick={() => m.setOpen(!m.open)} />
        </HeaderTip>
      ) : (
        <li className="pf-v6-c-nav__item">
          <button ref={m.toggleRef} type="button" className="pf-v6-c-nav__link" data-row="help" aria-haspopup="menu" aria-expanded={m.open} title={rail ? "Help" : undefined} aria-label={rail ? "Help" : undefined}
            onClick={() => m.setOpen(!m.open)}>
            <span className="pf-v6-c-nav__link-icon"><OutlinedQuestionCircleIcon /></span>
            <span className="pf-v6-c-nav__link-text"><span className="hcc-sb-row"><span className="hcc-sb-label">Help</span></span></span>
          </button>
        </li>
      )}
    />
  );
}

export function ShellAccountMenu({ rail, onOpenChange }: Props) {
  const m = useMenu(onOpenChange);
  const [look, setLook] = useState<AppearanceState | null>(null);
  useEffect(() => { if (m.open) setLook(readAppearance()); }, [m.open]);
  const u = ORG.user;
  const router = useRouter();
  const { ws } = resolve(usePathname() ?? "/");
  const run = (f: () => void) => { m.setOpen(false); f(); };

  const pick = (id: string) => {
    const [k, v] = id.split(":") as [AppearanceKey, string];
    setAppearance(k, v as never);
    setLook(readAppearance());
  };
  const groups: { key: AppearanceKey; label: React.ReactNode; options: readonly { id: string; name: string }[] }[] = [
    { key: "shell", label: "Layout", options: SHELLS },
    { key: "density", label: "Density", options: DENSITIES },
    { key: "theme", label: "Theme", options: THEMES },
    { key: "glass", label: <>Glass <span className="pf-v6-u-font-weight-normal">(trial)</span></>, options: GLASS_TINTS },
  ];
  const appearance = (
    <Menu className="hcc-menu hcc-appearance-menu" containsFlyout={false} onSelect={(_e, id) => { if (typeof id === "string") pick(id); }}>
      <MenuContent>
        {groups.map((g, i) => (
          <Fragment key={g.key}>
            {i > 0 && <Divider />}
            <MenuGroup label={g.label}>
              <MenuList>
                {g.options.map((o) => <MenuItem key={o.id} itemId={`${g.key}:${o.id}`} isSelected={look?.[g.key] === o.id}>{o.name}</MenuItem>)}
              </MenuList>
            </MenuGroup>
          </Fragment>
        ))}
      </MenuContent>
    </Menu>
  );
  const lookNote = look ? `${SHELLS.find((x) => x.id === look.shell)?.name ?? ""}, ${look.theme}` : "";
  const menu = (
    <Menu ref={m.menuRef} className="hcc-menu hcc-user-menu" containsFlyout>
      <div className="hcc-user-card">
        <span aria-hidden className="hcc-initials hcc-initials-lg">{u.initials}</span>
        <div className="hcc-user-who">
          <strong>{u.name}</strong>
          <span>{u.email}</span>
          <span className="hcc-user-meta"><span className="hcc-user-chip">{u.role}</span><span>Organization ID {ORG.orgId}</span></span>
        </div>
      </div>
      <MenuContent>
        <MenuList>
          <MenuItem itemId="prefs" icon={<CogIcon />} onClick={() => run(() => openShell("preferences"))}><span className="hcc-item-row">Preferences<Keys keys={keysOf(KEYS.preferences)} /></span></MenuItem>
          <MenuItem itemId="access" icon={<KeyIcon />} onClick={() => run(() => router.push(serviceHref(ws, "iam")))}>My access</MenuItem>
          <MenuItem itemId="notify" icon={<BellIcon />} onClick={() => run(() => router.push(serviceHref(ws, "console-settings")))}>Notification settings</MenuItem>
        </MenuList>
        <Divider />
        <MenuList>
          <MenuItem itemId="appearance" icon={<PaletteIcon />} flyoutMenu={appearance}>
            <span className="hcc-item-row">Appearance<span className="hcc-item-note">{lookNote}</span></span>
          </MenuItem>
        </MenuList>
        <Divider />
        <MenuList>
          <MenuItem itemId="keys" icon={<KeyboardIcon />} onClick={() => run(() => openShell("shortcuts"))}><span className="hcc-item-row">Keyboard shortcuts<Keys keys={keysOf(KEYS.shortcuts)} /></span></MenuItem>
        </MenuList>
        <Divider />
        <MenuGroup label="Demo">
          <MenuList>
            <MenuItem itemId="components" icon={<LayerGroupIcon />} onClick={() => run(() => router.push(wsHref(ws, "components")))}>Components</MenuItem>
            <MenuItem itemId="reset" icon={<UndoIcon />} onClick={() => run(() => { live.reset(); toast({ title: "Sample data reset" }); })}>Reset sample data</MenuItem>
          </MenuList>
        </MenuGroup>
        <Divider />
        <MenuList>
          <MenuItem itemId="out" className="hcc-item-danger" icon={<SignOutAltIcon />} onClick={() => run(() => toast({ title: "Signed out (demo)" }))}>Sign out</MenuItem>
        </MenuList>
      </MenuContent>
    </Menu>
  );
  return (
    <MenuContainer isOpen={m.open} onOpenChange={m.setOpen} menu={menu} menuRef={m.menuRef} toggleRef={m.toggleRef}
      popperProps={{ appendTo: () => document.body, direction: "up", position: "start", minWidth: "18rem" }}
      toggle={
        <MenuToggle ref={m.toggleRef} className="hcc-account hcc-ssb-account" variant="plain" onClick={() => m.setOpen(!m.open)} isExpanded={m.open}
          aria-label={`Account and settings: ${u.name}`} title={rail ? u.name : undefined}>
          <span className="hcc-account-in">
            <span aria-hidden className="hcc-initials">{u.initials}</span>
            <span className="hcc-account-who"><strong>{u.name}</strong><span>{u.role}</span></span>
            <ArrowsAltVIcon aria-hidden className="hcc-ssb-account-chev pf-v6-u-text-color-subtle" />
          </span>
        </MenuToggle>
      }
    />
  );
}
