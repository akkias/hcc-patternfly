"use client";

import { useRef, useState } from "react";
import {
  Divider, Menu, MenuContainer, MenuContent, MenuFooter, MenuGroup, MenuItem, MenuList,
  MenuToggle, TextInputGroup, TextInputGroupMain, TextInputGroupUtilities,
} from "@patternfly/react-core";
import AnsibleTowerIcon from "@patternfly/react-icons/dist/esm/icons/ansible-tower-icon";
import LinuxIcon from "@patternfly/react-icons/dist/esm/icons/linux-icon";
import OpenshiftIcon from "@patternfly/react-icons/dist/esm/icons/openshift-icon";
import { toast } from "@a/data/os-store";
import { CONSOLE } from "./sample";
import { KEYS } from "@shared/shortcuts";
import { openShell } from "@shared/shell/events";
import { ShellWorkspaceSelector } from "@shared/shell/workspace-selector";
import { HeaderTip } from "./HeaderAction";
import { BellIcon, CogIcon, DesktopIcon, KeyIcon, KeyboardIcon, PaletteIcon, SearchIcon, SignOutAltIcon, ThIcon, UndoIcon } from "@shared/pf/pf-icons";

function Initials({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const text = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return <span aria-hidden className={`hcc-initials hcc-initials-${size}`}>{text}</span>;
}

export const keysOf = (k: string): string[] => { const p = k.split(" "); return p.length === 2 && p[0] === "G" ? [p[0], "then", p[1]] : p; };

const MODIFIERS = /^(ctrl|control|alt|option|shift|cmd|command|meta|⌘|⌥|⇧|⌃)$/i;
export function Keys({ keys }: { keys: string[] }) {
  const parts: { text: string; word: boolean }[] = [];
  keys.forEach((k, i) => {
    const prev = keys[i - 1];
    if (i > 0 && k !== "then" && prev !== "then") parts.push({ text: MODIFIERS.test(prev) ? "+" : "/", word: true });
    parts.push({ text: k, word: k === "then" });
  });
  const label = parts.map((p) => (p.text === "+" ? "plus" : p.text === "/" ? "or" : p.text)).join(" ");
  return (
    <kbd className="hcc-keys" aria-label={`Shortcut: ${label}`}>
      {parts.map((p, i) => <span key={i} className={p.word ? "hcc-keys-word" : undefined} aria-hidden={p.word && p.text !== "then" ? true : undefined}>{p.text}</span>)}
    </kbd>
  );
}

export function SearchBar({ onOpen }: { onOpen: (query?: string) => void }) {
  return (
    <TextInputGroup className="hcc-searchbar" onClick={() => onOpen()}>
      <TextInputGroupMain
        icon={<SearchIcon />}
        placeholder="Search or ask"
        value=""
        aria-label="Search or ask. Opens the command center"
        inputProps={{ readOnly: true, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); onOpen(e.key); } } }}
      />
      <TextInputGroupUtilities><Keys keys={KEYS.search.split(" ")} /></TextInputGroupUtilities>
    </TextInputGroup>
  );
}

export function SearchAndCommandCenter() {
  return <div className="hcc-searchbar-wrap"><SearchBar onOpen={(q) => openShell("command-center", { query: q ?? "" })} /></div>;
}

const PLATFORM_ICON = { console: DesktopIcon, rhel: LinuxIcon, openshift: OpenshiftIcon, ansible: AnsibleTowerIcon } as const;
type PlatformId = keyof typeof PLATFORM_ICON;

export function PlatformSelector() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<PlatformId>("console");
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const Icon = PLATFORM_ICON[current];
  const name = CONSOLE.platforms.find((p) => p.id === current)!.name;
  const pick = (id: PlatformId) => { setCurrent(id); setOpen(false); };
  const menu = (
    <Menu ref={menuRef} className="hcc-menu hcc-platform-menu" onSelect={(_e, id) => {
      if (id === "browse") { setOpen(false); toast({ title: "The full service catalog opens here" }); return; }
      if (typeof id === "string" && id in PLATFORM_ICON) pick(id as PlatformId);
      else setOpen(false);
    }} selected={current}>
      <MenuContent>
        <MenuList>
          <MenuItem itemId="console" icon={<DesktopIcon />} isSelected={current === "console"}>Console</MenuItem>
        </MenuList>
        <Divider />
        <MenuGroup label="Platforms">
          <MenuList>
            {CONSOLE.platforms.filter((p) => p.id !== "console").map((p) => {
              const PIcon = PLATFORM_ICON[p.id];
              return <MenuItem key={p.id} itemId={p.id} icon={<PIcon />} isSelected={current === p.id}>{p.name}</MenuItem>;
            })}
          </MenuList>
        </MenuGroup>
        <Divider />
        <MenuGroup label="Starred">
          <MenuList>
            {CONSOLE.starred.map((s) => <MenuItem key={s.title} itemId={s.title} description={s.kind}>{s.title}</MenuItem>)}
          </MenuList>
        </MenuGroup>
      </MenuContent>
      <MenuFooter>
        <MenuList>
          <MenuItem itemId="browse" icon={<ThIcon />}>Browse all services</MenuItem>
        </MenuList>
      </MenuFooter>
    </Menu>
  );
  return (
    <MenuContainer
      isOpen={open}
      onOpenChange={setOpen}
      menu={menu}
      menuRef={menuRef}
      toggleRef={toggleRef}
      popperProps={{ minWidth: "18rem", appendTo: () => document.body }}
      toggle={
        <MenuToggle ref={toggleRef} className="hcc-scope" icon={<Icon />} onClick={() => setOpen(!open)} isExpanded={open} aria-label={`Platform: ${name}, switch platform`}>
          {name}
        </MenuToggle>
      }
    />
  );
}

export function WorkspaceSelector({ variant = "masthead" }: { variant?: "sidebar" | "masthead" | "rail" } = {}) {
  return <ShellWorkspaceSelector variant={variant} />;
}

export function UserMenu({ compact = false }: { compact?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">("system");
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const u = CONSOLE.user;
  const say = (title: string) => { setOpen(false); toast({ title }); };
  const appearance = (
    <Menu className="hcc-menu" containsFlyout={false} onSelect={(_e, id) => { setTheme(id as typeof theme); }} selected={theme}>
      <MenuContent>
        <MenuGroup label="Theme">
          <MenuList>
            {(["light", "dark", "system"] as const).map((t) => <MenuItem key={t} itemId={t} isSelected={theme === t}>{t === "system" ? "Match system" : t[0].toUpperCase() + t.slice(1)}</MenuItem>)}
          </MenuList>
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
  const menu = (
    <Menu ref={menuRef} className="hcc-menu hcc-user-menu" containsFlyout>
      <div className="hcc-user-card">
        <Initials name={u.name} size="lg" />
        <div className="hcc-user-who">
          <strong>{u.name}</strong>
          <span>{u.email}</span>
          <span className="hcc-user-meta"><span className="hcc-user-chip">{u.role}</span><span>Organization ID {u.orgNumber}</span></span>
        </div>
      </div>
      <MenuContent>
        <MenuList>
          <MenuItem itemId="prefs" icon={<CogIcon />} onClick={() => { setOpen(false); openShell("preferences"); }}><span className="hcc-item-row">Preferences<Keys keys={keysOf(KEYS.preferences)} /></span></MenuItem>
          <MenuItem itemId="access" icon={<KeyIcon />} onClick={() => say("My access opens here")}>My access</MenuItem>
          <MenuItem itemId="notify" icon={<BellIcon />} onClick={() => say("Notification settings open here")}>Notification settings</MenuItem>
        </MenuList>
        <Divider />
        <MenuList>
          <MenuItem itemId="appearance" icon={<PaletteIcon />} flyoutMenu={appearance}><span className="hcc-item-row">Appearance<span className="hcc-item-note">{theme === "system" ? "Match system" : theme[0].toUpperCase() + theme.slice(1)}</span></span></MenuItem>
          <MenuItem itemId="keys" icon={<KeyboardIcon />} onClick={() => { setOpen(false); openShell("shortcuts"); }}><span className="hcc-item-row">Keyboard shortcuts<Keys keys={keysOf(KEYS.shortcuts)} /></span></MenuItem>
        </MenuList>
        <Divider />
        <MenuGroup label="Demo">
          <MenuList>
            <MenuItem itemId="reset" icon={<UndoIcon />} onClick={() => say("Sample data reset")}>Reset sample data</MenuItem>
          </MenuList>
        </MenuGroup>
        <Divider />
        <MenuList>
          <MenuItem itemId="out" className="hcc-item-danger" icon={<SignOutAltIcon />} onClick={() => say("Signed out (demo)")}>Sign out</MenuItem>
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
      popperProps={{ minWidth: "18rem", appendTo: () => document.body, direction: compact ? "down" : "up", position: compact ? "end" : "start" }}
      toggle={
        compact ? <HeaderTip content={`Account and help: ${u.name}`}><MenuToggle ref={toggleRef} className="hcc-account hcc-hdr-action" variant="plain" onClick={() => setOpen(!open)} isExpanded={open} aria-label={`Account and help: ${u.name}`}>
          <span className="hcc-account-in">
            <Initials name={u.name} />
            {!compact && <span className="hcc-account-who"><strong>{u.name}</strong><span>{u.title}</span></span>}
          </span>
        </MenuToggle></HeaderTip> : <MenuToggle ref={toggleRef} className="hcc-account" variant="plain" onClick={() => setOpen(!open)} isExpanded={open} aria-label={`Account and help: ${u.name}`}>
          <span className="hcc-account-in">
            <Initials name={u.name} />
            {!compact && <span className="hcc-account-who"><strong>{u.name}</strong><span>{u.title}</span></span>}
          </span>
        </MenuToggle>
      }
    />
  );
}
