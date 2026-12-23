"use client";

import { stripBase } from "@shared/static/base-path";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Button, Divider, Flex, FlexItem, Label, Menu, MenuContainer, MenuContent, MenuFooter, MenuGroup, MenuItem, MenuList, MenuSearch,
  MenuSearchInput, MenuToggle, SearchInput, Truncate,
} from "@patternfly/react-core";
import { toast } from "@a/data/os-store";
import { CLUSTERS, SYSTEMS } from "@a/data/seed/records";
import { plural } from "@a/lib/format";
import { AngleRightIcon, ArrowsAltVIcon, BuildingIcon, LockIcon } from "@shared/pf/pf-icons";
import { ORG, WORKSPACES, resolve, serviceHref } from "./model";

export type WsTone = "blue" | "teal" | "orange" | "purple";
export type WsSpace = { id: string; name: string; note?: string; readOnly?: boolean; tone?: WsTone; href?: string };
export type WsOrg = { id: string; name: string; number: string; access: string; spaces: WsSpace[] };

export const WS_TONE: Record<string, WsTone> = { production: "blue", staging: "teal", "retail-edge-apac": "orange" };
export const wsTone = (id: string): WsTone => WS_TONE[id] ?? "purple";

export const wsInitials = (name: string) =>
  name.split(/[\s\u2013\u2014-]+/).filter((w) => /\p{L}/u.test(w)).map((w) => w.match(/\p{L}/u)![0]).slice(0, 2).join("").toUpperCase() || name.slice(0, 1).toUpperCase();

export function inWorkspace(pathname: string, ws: string) {
  const parts = pathname.split("/").filter(Boolean);
  parts[0] = ws;
  const tail = typeof window === "undefined" ? "" : window.location.search + window.location.hash;
  return `/${parts.join("/")}${tail}`;
}

export const DEMO_ORGS: WsOrg[] = [
  { id: "labs", name: "Northwind Labs", number: "8123377", access: "Viewer", spaces: [
    { id: "sandbox", name: "Sandbox", note: "12 systems, 1 cluster", readOnly: true, tone: "purple" },
    { id: "research", name: "Research", note: "4 systems, 0 clusters", readOnly: true, tone: "purple" },
  ] },
  { id: "tidewater", name: "Tidewater Partners", number: "9044510", access: "Partner access", spaces: [
    { id: "managed", name: "Managed services", note: "38 systems, 3 clusters", tone: "purple" },
  ] },
];

export function shellOrgs(pathname: string): WsOrg[] {
  const spaces = WORKSPACES.map((w): WsSpace => {
    const sys = SYSTEMS.filter((s) => s.workspace === w.id).length;
    const cl = CLUSTERS.filter((c) => c.workspace === w.id).length;
    return {
      id: w.id, name: w.name, readOnly: w.readOnly, tone: wsTone(w.id), href: inWorkspace(pathname, w.id),
      note: sys || cl ? `${plural(sys, "system")}, ${plural(cl, "cluster")}` : "No systems yet",
    };
  });
  return [{ id: "northwind", name: ORG.name, number: ORG.orgId, access: "Organization admin", spaces }, ...DEMO_ORGS];
}

const SEARCH_FROM = 4;

export function WsTile({ name, tone = "purple" }: { name: string; tone?: WsTone }) {
  return <Label isCompact color={tone} className="hcc-ws-tile pf-v6-u-font-weight-bold" aria-hidden>{wsInitials(name)}</Label>;
}

const Dot = ({ tone }: { tone?: WsTone }) => <span aria-hidden className="pfs-env" data-tone={tone} />;

export type WorkspaceSelectorProps = {
  orgs: WsOrg[];
  orgId: string;
  spaceId: string;
  variant?: "sidebar" | "masthead" | "rail";

  onNavigate: (href: string, spaceId?: string) => void;
  manageHref: string;
  onOpenChange?: (open: boolean) => void;
};

export function WorkspaceSelector({ orgs, orgId, spaceId, variant = "sidebar", onNavigate, manageHref, onOpenChange }: WorkspaceSelectorProps) {
  const [open, setOpenState] = useState(false);
  const [orgView, setOrgView] = useState(orgId);
  const [q, setQ] = useState("");
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const home = orgs.find((o) => o.id === orgId) ?? orgs[0];
  const space = home.spaces.find((s) => s.id === spaceId) ?? { id: spaceId, name: spaceId, tone: "purple" as WsTone };
  const org = orgs.find((o) => o.id === orgView) ?? home;
  const list = org.spaces.filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()));
  const searchable = org.spaces.length >= SEARCH_FROM;

  const setOpen = (o: boolean) => {
    setOpenState(o);
    onOpenChange?.(o);
    if (o) setOrgView(orgId);
    else setQ("");
  };
  const close = () => { setOpen(false); toggleRef.current?.focus(); };

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      (searchRef.current ?? menuRef.current?.querySelector<HTMLElement>(".hcc-ws-list .pf-m-selected .pf-v6-c-menu__item, .hcc-ws-list .pf-v6-c-menu__item.pf-m-selected"))?.focus();
    }, 0);
    return () => window.clearTimeout(t);
  }, [open]);

  const intoList = () => {
    const first = searchRef.current ?? menuRef.current?.querySelector<HTMLElement>(".hcc-ws-list .pf-v6-c-menu__item:not([aria-disabled='true'])");
    first?.focus();
  };
  const toOrgs = () => menuRef.current?.querySelector<HTMLElement>(".hcc-ws-org-on .pf-v6-c-menu__item")?.focus();

  const menu = (
    <Menu ref={menuRef} className="hcc-ws-menu hcc-nav-menu" isScrollable
      onSelect={(_e, id) => {
        if (typeof id !== "string") return;
        if (id.startsWith("org:")) { setOrgView(id.slice(4)); setQ(""); return; }
        const s = org.spaces.find((x) => x.id === id);
        if (!s?.href) return;
        close();
        if (org.id === orgId && s.id === spaceId) return;
        onNavigate(s.href, s.id);
      }}>
      <div className="hcc-ws-panes">
        <MenuContent className="hcc-ws-orgs">
          <MenuGroup label="Organizations">
            <MenuList>
              {orgs.map((o) => (
                <MenuItem key={o.id} itemId={`org:${o.id}`} className={o.id === org.id ? "hcc-ws-org-on" : undefined}
                  aria-current={o.id === org.id || undefined}
                  onKeyDown={(e: React.KeyboardEvent) => { if (e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); if (o.id !== org.id) setOrgView(o.id); setTimeout(intoList); } }}>
                  <Flex flexWrap={{ default: "nowrap" }} alignItems={{ default: "alignItemsCenter" }} gap={{ default: "gapSm" }}>
                    <Label isCompact variant="outline" className="hcc-ws-tile" aria-hidden><BuildingIcon /></Label>
                    <Flex direction={{ default: "column" }} gap={{ default: "gapNone" }} flex={{ default: "flex_1" }} className="hcc-ws-clip">
                      <Truncate content={o.name} />
                      <span className="pf-v6-c-menu__item-description hcc-ws-clip">{o.access}</span>
                    </Flex>
                    <AngleRightIcon className="pf-v6-u-text-color-subtle" />
                  </Flex>
                </MenuItem>
              ))}
            </MenuList>
          </MenuGroup>
        </MenuContent>
        <Divider orientation={{ default: "horizontal", md: "vertical" }} />
        <MenuContent className="hcc-ws-list" maxMenuHeight="24rem"
          onKeyDown={(e: React.KeyboardEvent) => { if (e.key === "ArrowLeft" && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); e.stopPropagation(); toOrgs(); } }}>
          <MenuGroup label={`Workspaces in ${org.name}`}>
            {searchable && (
              <MenuSearch>
                <MenuSearchInput>
                  <SearchInput ref={searchRef} aria-label="Find a workspace" placeholder="Find a workspace" value={q}
                    onChange={(_e, v) => setQ(v)} onClear={() => setQ("")}
                    onKeyDown={(e: React.KeyboardEvent) => {
                      if (e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); menuRef.current?.querySelector<HTMLElement>(".hcc-ws-list .pf-v6-c-menu__item")?.focus(); }
                    }} />
                </MenuSearchInput>
              </MenuSearch>
            )}
            <MenuList>
              {list.length === 0 && <MenuItem isDisabled itemId="none">No workspace matches</MenuItem>}
              {list.map((s) => (
                <MenuItem key={s.id} itemId={s.id} isSelected={org.id === orgId && s.id === spaceId}
                  isAriaDisabled={!s.href}>
                  <Flex flexWrap={{ default: "nowrap" }} alignItems={{ default: "alignItemsCenter" }} gap={{ default: "gapSm" }}>
                    <WsTile name={s.name} tone={s.tone} />
                    <Flex direction={{ default: "column" }} gap={{ default: "gapNone" }} flex={{ default: "flex_1" }} className="hcc-ws-clip">
                      <Truncate content={s.name} />
                      <span className="pf-v6-c-menu__item-description hcc-ws-clip">{s.href ? s.note : "Not available in this demo"}</span>
                    </Flex>
                    {s.readOnly && (
                      <Flex flexWrap={{ default: "nowrap" }} alignItems={{ default: "alignItemsCenter" }} gap={{ default: "gapXs" }} flex={{ default: "flexNone" }} className="pf-v6-u-font-size-xs pf-v6-u-text-color-subtle">
                        <LockIcon />Read-only
                      </Flex>
                    )}
                  </Flex>
                </MenuItem>
              ))}
            </MenuList>
          </MenuGroup>
        </MenuContent>
      </div>
      <MenuFooter>
        <Flex flexWrap={{ default: "nowrap" }} alignItems={{ default: "alignItemsCenter" }} justifyContent={{ default: "justifyContentSpaceBetween" }} spaceItems={{ default: "spaceItemsMd" }}>
          <span className="pf-v6-u-font-size-xs pf-v6-u-text-color-subtle">
            Organization ID {org.number}. {org.id === orgId ? "Switching keeps you on this page." : "A demo organization: its workspaces don't open."}
          </span>
          <Button variant="tertiary" component="a" href={manageHref}
            onClick={(e: React.MouseEvent) => { e.preventDefault(); close(); onNavigate(manageHref); }}>
            Manage
          </Button>
        </Flex>
      </MenuFooter>
    </Menu>
  );

  const label = `Workspace: ${space.name}${space.readOnly ? ", read-only" : ""}, in ${home.name}. Change workspace`;
  const toggle =
    variant === "rail" ? (
      <MenuToggle ref={toggleRef} variant="plain" className="hcc-ws-toggle hcc-ws-rail" isExpanded={open} onClick={() => setOpen(!open)}
        aria-label={label} title={`${home.name} · ${space.name}`}>
        <WsTile name={space.name} tone={space.tone} /><Dot tone={space.tone} />
      </MenuToggle>
    ) : (
      <MenuToggle ref={toggleRef} className={`hcc-scope hcc-ws-toggle${variant === "masthead" ? " hcc-mh-ws" : ""}`} size={variant === "masthead" ? "sm" : undefined}
        isFullWidth={variant === "sidebar"} isExpanded={open} onClick={() => setOpen(!open)} aria-label={label} title={`${home.name} · ${space.name}`}
        icon={<Dot tone={space.tone} />}>
        <Flex flexWrap={{ default: "nowrap" }} alignItems={{ default: "alignItemsCenter" }} spaceItems={{ default: "spaceItemsSm" }}>
          <FlexItem flex={{ default: "flex_1" }} className="hcc-ws-clip pf-v6-u-font-weight-bold pf-v6-u-text-align-start">{space.name}</FlexItem>
          {space.readOnly && <LockIcon className="pf-v6-u-text-color-subtle" aria-label="Read-only" />}
          <ArrowsAltVIcon className="pf-v6-u-text-color-subtle" />
        </Flex>
      </MenuToggle>
    );

  return (
    <MenuContainer isOpen={open} onOpenChange={setOpen} menu={menu} menuRef={menuRef} toggleRef={toggleRef} toggle={toggle}
      popperProps={{ appendTo: () => document.body, position: "start", preventOverflow: true }} />
  );
}

export function ShellWorkspaceSelector({ variant = "sidebar", onOpenChange }: { variant?: WorkspaceSelectorProps["variant"]; onOpenChange?: (open: boolean) => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const r = resolve(pathname);
  const orgs = useMemo(() => shellOrgs(pathname), [pathname]);
  return (
    <WorkspaceSelector orgs={orgs} orgId="northwind" spaceId={r.ws} variant={variant} onOpenChange={onOpenChange}
      manageHref={serviceHref(r.ws, "iam")}
      onNavigate={(href, spaceId) => {

        if (spaceId) { router.push(inWorkspace(stripBase(window.location.pathname), spaceId)); return; }
        router.push(href);
        toast({ title: "Workspaces are managed in Identity & Access Management" });
      }} />
  );
}
