"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Divider, Dropdown, DropdownItem, DropdownList, Flex, FlexItem, MenuToggle } from "@patternfly/react-core";
import { ArrowsAltVIcon, DesktopIcon, ThLargeIcon } from "@shared/pf/pf-icons";
import { MoreMenuItems } from "@shared/pf/parts";
import type { MorePlaces, Place } from "@shared/nav/places";
import { MAIN_PLACES, SHELL_SERVICES, resolve, serviceHref, wsHref } from "./model";
import { ServiceIcon } from "./sidebar-parts";
import { ShellWorkspaceSelector } from "./workspace-selector";

export function WorkspaceSwitch() {
  return <ShellWorkspaceSelector variant="masthead" />;
}

const BRAND = ["rhel", "openshift", "ansible"];
export const placeIcon = (id: string) => (id === "console" ? <DesktopIcon /> : BRAND.includes(id) ? <ServiceIcon id={id} /> : <ThLargeIcon />);

export function shellPlaces(ws: string, place: string): { tabs: Place[]; more: MorePlaces } {
  const p = (s: (typeof SHELL_SERVICES)[number]): Place => ({ id: s.id, label: s.shortName, name: s.name, href: serviceHref(ws, s.id), icon: placeIcon(s.id), current: place === s.id });
  return {
    tabs: [
      { id: "console", label: "Console", name: "Console", href: wsHref(ws), icon: placeIcon("console"), current: place === "console" },
      ...MAIN_PLACES.map((id) => SHELL_SERVICES.find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => !!s).map(p),
    ],
    more: { items: SHELL_SERVICES.filter((s) => !(MAIN_PLACES as readonly string[]).includes(s.id)).map(p), allHref: wsHref(ws, "services") },
  };
}

export function PlaceSwitch() {
  const pathname = usePathname();
  const router = useRouter();
  const r = resolve(pathname);
  const [open, setOpen] = useState(false);
  const { tabs, more } = shellPlaces(r.ws, r.place);
  const current = [...tabs, ...more.items].find((t) => t.current) ?? tabs[0];
  return (
    <Dropdown
      isOpen={open}
      onOpenChange={setOpen}
      onSelect={() => setOpen(false)}
      popperProps={{ minWidth: "16rem", appendTo: () => document.body }}
      toggle={(ref) => (
        <MenuToggle ref={ref} size="sm" className="hcc-scope hcc-ws-toggle hcc-mh-place" isExpanded={open} onClick={() => setOpen((o) => !o)} icon={current.icon}
          aria-label={`Place: ${current.name ?? current.label}. Change place`}>
          <Flex flexWrap={{ default: "nowrap" }} alignItems={{ default: "alignItemsCenter" }} spaceItems={{ default: "spaceItemsSm" }}>
            <FlexItem>{current.label}</FlexItem>
            <ArrowsAltVIcon className="pf-v6-u-text-color-subtle" />
          </Flex>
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
