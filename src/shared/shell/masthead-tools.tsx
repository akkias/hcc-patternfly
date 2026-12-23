"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, Divider, Menu, MenuContainer, MenuContent, MenuGroup, MenuItem, MenuList, MenuToggle } from "@patternfly/react-core";
import RhUiAiExperienceIcon from "@patternfly/react-icons/dist/esm/icons/rh-ui-ai-experience-icon";
import { toast } from "@a/data/os-store";
import { readAppearance, setAppearance, type ThemeId } from "@shared/appearance";
import { HeaderTip } from "@shared/console/HeaderAction";
import { Keys, SearchBar, keysOf } from "@shared/console/ConsoleChrome";
import { KEYS } from "@shared/shortcuts";
import { BellIcon, CogIcon, KeyIcon, KeyboardIcon, PaletteIcon, SearchIcon, SignOutAltIcon, UndoIcon } from "@shared/pf/pf-icons";
import { openShell } from "./events";
import { ORG, resolve, serviceHref, wsHref } from "./model";
import { shell, useShell } from "./state";
import { notifyDrawer, useNotifications, useNotifyOpen } from "./notification-drawer";

export function MastheadSearchField() {
  return <div className="hcc-searchbar-wrap hcc-mh-search-field"><SearchBar onOpen={(query) => openShell("command-center", { query })} /></div>;
}

export function MastheadSearchIcon() {
  return (
    <HeaderTip content="Search or ask" keys={KEYS.search}>
      <Button variant="plain" className="hcc-tool hcc-hdr-action hcc-mh-search-icon" icon={<SearchIcon />} aria-label="Search or ask" onClick={() => openShell("command-center")} />
    </HeaderTip>
  );
}

export function InboxBell() {
  const { unread } = useNotifications();
  const open = useNotifyOpen();
  const label = unread ? `Notifications, ${unread} unread` : "Notifications";
  return (
    <HeaderTip content="Notifications" keys={KEYS.notifications}>
      <Button variant="plain" className="hcc-tool hcc-hdr-action" aria-label={label} aria-expanded={open} isClicked={open} onClick={notifyDrawer.toggle}
        icon={<span className="hcc-tool-badged"><BellIcon />{unread > 0 && <span className="hcc-tool-badge">{unread > 9 ? "9+" : unread}</span>}</span>} />
    </HeaderTip>
  );
}

export function AskToggle() {
  const { askOpen } = useShell();
  return (
    <HeaderTip content="Ask Red Hat" keys={KEYS.ask}>
      <Button variant="plain" className="hcc-tool hcc-hdr-action pfs-ask" aria-pressed={askOpen} aria-label="Ask Red Hat"
        icon={<RhUiAiExperienceIcon />} onClick={() => shell.toggleAsk()} />
    </HeaderTip>
  );
}

const THEMES: { id: ThemeId; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "Match system" },
];

export function MastheadAccount() {
  const pathname = usePathname();
  const router = useRouter();
  const { ws } = resolve(pathname);
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeId>("system");
  useEffect(() => {
    const sync = () => setTheme(readAppearance().theme);
    sync();
    window.addEventListener("hcc-appearance", sync);
    return () => window.removeEventListener("hcc-appearance", sync);
  }, []);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const u = ORG.user;
  const go = (href: string) => { setOpen(false); router.push(href); };
  const shellOverlay = (e: "preferences" | "shortcuts") => { setOpen(false); openShell(e); };
  const themeName = THEMES.find((t) => t.id === theme)?.label ?? "Match system";
  const appearance = (
    <Menu className="hcc-menu" onSelect={(_e, id) => { setAppearance("theme", id as ThemeId); setTheme(id as ThemeId); }} selected={theme}>
      <MenuContent>
        <MenuGroup label="Theme">
          <MenuList>{THEMES.map((t) => <MenuItem key={t.id} itemId={t.id} isSelected={theme === t.id}>{t.label}</MenuItem>)}</MenuList>
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
  const menu = (
    <Menu ref={menuRef} className="hcc-menu hcc-user-menu" containsFlyout>
      <div className="hcc-user-card">
        <span aria-hidden className="hcc-initials hcc-initials-lg">{u.initials}</span>
        <div className="hcc-user-who">
          <strong>{u.name}</strong>
          <span>{u.email}</span>
          <span className="hcc-user-meta"><span className="hcc-user-chip">{u.role}</span><span>{ORG.name} · {ORG.orgId}</span></span>
        </div>
      </div>
      <MenuContent>
        <MenuList>
          <MenuItem itemId="prefs" icon={<CogIcon />} onClick={() => shellOverlay("preferences")}><span className="hcc-item-row">Preferences<Keys keys={keysOf(KEYS.preferences)} /></span></MenuItem>
          <MenuItem itemId="access" icon={<KeyIcon />} onClick={() => go(serviceHref(ws, "iam"))}>My access</MenuItem>
          <MenuItem itemId="notify" icon={<BellIcon />} onClick={() => go(serviceHref(ws, "console-settings"))}>Notification settings</MenuItem>
        </MenuList>
        <Divider />
        <MenuList>
          <MenuItem itemId="appearance" icon={<PaletteIcon />} flyoutMenu={appearance}><span className="hcc-item-row">Appearance<span className="hcc-item-note">{themeName}</span></span></MenuItem>
          <MenuItem itemId="keys" icon={<KeyboardIcon />} onClick={() => shellOverlay("shortcuts")}><span className="hcc-item-row">Keyboard shortcuts<Keys keys={keysOf(KEYS.shortcuts)} /></span></MenuItem>
        </MenuList>
        <Divider />
        <MenuGroup label="Demo">
          <MenuList>
            <MenuItem itemId="reset" icon={<UndoIcon />} onClick={() => { setOpen(false); toast({ title: "Sample data reset" }); }}>Reset sample data</MenuItem>
          </MenuList>
        </MenuGroup>
        <Divider />
        <MenuList>
          <MenuItem itemId="out" className="hcc-item-danger" icon={<SignOutAltIcon />} onClick={() => { setOpen(false); toast({ title: "Signed out (demo)" }); }}>Sign out</MenuItem>
        </MenuList>
      </MenuContent>
    </Menu>
  );
  return (
    <MenuContainer
      isOpen={open}
      onOpenChange={setOpen}
      menu={menu}
      menuRef={menuRef}
      toggleRef={toggleRef}
      popperProps={{ minWidth: "18rem", appendTo: () => document.body, direction: "down", position: "end" }}
      toggle={
        <HeaderTip content={`Account: ${u.name}`}>
          <MenuToggle ref={toggleRef} className="hcc-account hcc-hdr-action" variant="plain" onClick={() => setOpen(!open)} isExpanded={open} aria-label={`Account: ${u.name}`}>
            <span className="hcc-account-in"><span aria-hidden className="hcc-initials">{u.initials}</span></span>
          </MenuToggle>
        </HeaderTip>
      }
    />
  );
}
