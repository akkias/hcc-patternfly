"use client";

import { useState } from "react";
import { Button, Tab, Tabs, TabTitleText } from "@patternfly/react-core";
import RhUiAiExperienceIcon from "@patternfly/react-icons/dist/esm/icons/rh-ui-ai-experience-icon";
import { RedhatLogo } from "@a/components/logos/redhat";
import { toast } from "@a/data/os-store";
import { CommandCenter } from "./CommandCenter";
import { HeaderTip } from "./HeaderAction";
import { PlatformSelector, UserMenu, WorkspaceSelector } from "./ConsoleChrome";
import { TaskCenter } from "./ContextBar";
import { FreezeChip } from "./ShellExtras";
import { ConsoleSidebar } from "./SidebarSample";
import { CONSOLE } from "./sample";
import { BarsIcon, SearchIcon, RhUiThumbtackIcon as ThumbtackIcon, RhUiThumbtackFillIcon as ThumbtackFillIcon, TimesIcon, BellIcon } from "@shared/pf/pf-icons";

function Tools({ onSearch }: { onSearch: () => void }) {
  const [unread, setUnread] = useState(23);
  return (
    <div className="hcc-mh-tools">
      <TaskCenter />
      <FreezeChip />
      <HeaderTip content="Search or ask (Ctrl K)"><Button variant="plain" className="hcc-tool hcc-hdr-action" icon={<SearchIcon />} aria-label="Search or ask (Ctrl K)" onClick={onSearch} /></HeaderTip>
      <HeaderTip content={unread ? `Inbox activity, ${unread} unread` : "Inbox activity"}><Button variant="plain" className="hcc-tool hcc-hdr-action" aria-label={`Inbox activity, ${unread} unread`} onClick={() => { setUnread(0); toast({ title: "Inbox activity opens here" }); }}
        icon={<span className="hcc-tool-badged"><BellIcon />{unread > 0 && <span className="hcc-tool-badge">{unread > 9 ? "9+" : unread}</span>}</span>} /></HeaderTip>
      <HeaderTip content="Ask Red Hat"><Button variant="plain" className="hcc-tool hcc-hdr-action pfs-ask" icon={<RhUiAiExperienceIcon />} aria-label="Ask Red Hat" onClick={() => toast({ title: "Ask docks beside the page" })} /></HeaderTip>
      <UserMenu compact />
    </div>
  );
}

function OrgMark() {
  const org = CONSOLE.orgs[0];
  return (
    <span className="hcc-mh-org" title={`Organization ${org.number}`}>
      <span aria-hidden className="hcc-mh-org-tile">{org.name[0]}</span>
      <span className="hcc-mh-org-name">{org.name}</span>
    </span>
  );
}

export function MastheadStage() {
  const [cc, setCc] = useState(false);
  const [tab, setTab] = useState<string | number>("inbox");
  const [pinned, setPinned] = useState(false);
  return (
    <div className="hcc-mh-stage">
      <header className="hcc-mh">
        <RedhatLogo type="wordmark" title="Red Hat Hybrid Cloud Console" className="hcc-mh-logo" />
        <span aria-hidden className="hcc-mh-rule" />
        <OrgMark />
        <div className="hcc-mh-ws"><WorkspaceSelector /></div>
        <Tools onSearch={() => setCc(true)} />
      </header>
      <CommandCenter open={cc} onOpenChange={setCc} />
      <div className="hcc-mh-card">
        <div className="hcc-mh-appbar">
          <PlatformSelector />
          <span aria-hidden className="hcc-mh-rule" />
          <Tabs activeKey={tab} onSelect={(_e, k) => setTab(k)} aria-label="Console pages" className="hcc-mh-tabs" isBox={false} inset={{ default: "insetNone" }}>
            <Tab eventKey="home" title={<TabTitleText>Home</TabTitleText>} />
            <Tab eventKey="inbox" title={<TabTitleText>Inbox <span className="hcc-mh-count">21</span></TabTitleText>} />
            <Tab eventKey="services" title={<TabTitleText>All services</TabTitleText>} />
            <Tab eventKey="guide" title={<TabTitleText>Get started</TabTitleText>} />
          </Tabs>
          <HeaderTip content={pinned ? "Unpin this page" : "Pin this page"}><Button variant="plain" className="hcc-mh-pin hcc-cb-pin hcc-hdr-action" aria-pressed={pinned} aria-label={pinned ? "Unpin this page" : "Pin this page"}
            icon={pinned ? <ThumbtackFillIcon /> : <ThumbtackIcon />} onClick={() => setPinned(!pinned)} /></HeaderTip>
        </div>
        <div className="hcc-sb-page hcc-cb-page" aria-hidden><span /><span /><span /></div>
      </div>
    </div>
  );
}

export function PhoneStage({ open: startOpen = false }: { open?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <div className="hcc-phone">
      <header className="hcc-phone-bar">
        <Button variant="plain" className="hcc-hdr-action" icon={open ? <TimesIcon /> : <BarsIcon />} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)} />
        <RedhatLogo type="wordmark" title="Red Hat" className="hcc-phone-logo" />
        <span className="hcc-phone-end">
          <HeaderTip content="Search or ask"><Button variant="plain" className="hcc-tool hcc-hdr-action" icon={<SearchIcon />} aria-label="Search or ask" onClick={() => toast({ title: "Search opens full screen" })} /></HeaderTip>
          <UserMenu compact />
        </span>
      </header>
      <div className="hcc-phone-body">
        <div className="hcc-sb-page hcc-cb-page" aria-hidden><span /><span /><span /></div>
        {open && (
          <>
            <div className="hcc-phone-scrim" aria-hidden onClick={() => setOpen(false)} />
            <div className="hcc-phone-sheet" role="dialog" aria-modal="true" aria-label="Menu"
              onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
              <ConsoleSidebar />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
