"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Masthead, MastheadBrand, MastheadContent, MastheadLogo, MastheadMain, MastheadToggle, PageToggleButton,
  Toolbar, ToolbarContent, ToolbarGroup, ToolbarItem,
} from "@patternfly/react-core";
import { RedhatLogo } from "@a/components/logos/redhat";
import { HeaderTip } from "@shared/console/HeaderAction";
import { LiveTaskCenter } from "@shared/console/ContextBar";
import { resolve, wsHref } from "./model";
import { PlaceSwitch, WorkspaceSwitch } from "./masthead-scope";
import { AskToggle, InboxBell, MastheadAccount, MastheadSearchIcon } from "./masthead-tools";
import { ShellHelpMenu } from "./sidebar-account";
import { PhoneSheet } from "./phone-sheet";

export function ShellMasthead() {
  const { ws } = resolve(usePathname());
  return (
    <Masthead className="hcc-shell-mh" display={{ default: "inline" }}>
      <MastheadMain>
        <MastheadToggle>
          <HeaderTip content="Menu"><PageToggleButton isHamburgerButton id="nav-toggle" className="hcc-hdr-action" aria-label="Global navigation" /></HeaderTip>
        </MastheadToggle>
        <MastheadBrand>
          <MastheadLogo component={Link} href={wsHref(ws)} aria-label="Red Hat Hybrid Cloud Console, home">
            <RedhatLogo type="wordmark" title="Red Hat Hybrid Cloud Console" className="pfs-logo hcc-mh-logo" />
          </MastheadLogo>
        </MastheadBrand>
      </MastheadMain>
      <MastheadContent>
        <Toolbar isFullHeight isStatic className="hcc-mh-bar">
          <ToolbarContent>
            <ToolbarGroup className="hcc-mh-scope" gap={{ default: "gapSm" }}>
              <ToolbarItem className="hcc-mh-ws-item"><WorkspaceSwitch /></ToolbarItem>
              <ToolbarItem className="hcc-mh-place-item"><PlaceSwitch /></ToolbarItem>
            </ToolbarGroup>
            <ToolbarGroup align={{ default: "alignEnd" }} gap={{ default: "gapXs" }} className="hcc-mh-tools">
              <ToolbarItem className="hcc-mh-desk"><LiveTaskCenter ws={ws} /></ToolbarItem>
              <ToolbarItem className="hcc-mh-search"><MastheadSearchIcon /></ToolbarItem>
              <ToolbarItem className="hcc-mh-bell"><InboxBell /></ToolbarItem>
              <ToolbarItem className="hcc-mh-desk"><AskToggle /></ToolbarItem>
              <ToolbarItem className="hcc-mh-desk hcc-mh-help"><ShellHelpMenu header /></ToolbarItem>
              <ToolbarItem><MastheadAccount /></ToolbarItem>
            </ToolbarGroup>
          </ToolbarContent>
        </Toolbar>
      </MastheadContent>
      <PhoneSheet />
    </Masthead>
  );
}
export { MastheadAppBar } from "./masthead-appbar";
