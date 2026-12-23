"use client";

import { useRef, useState } from "react";
import {
  Badge, Button, Checkbox, DescriptionList, DescriptionListDescription, DescriptionListGroup, DescriptionListTerm, Divider,
  Drawer, DrawerActions, DrawerCloseButton, DrawerContent, DrawerContentBody, DrawerHead, DrawerPanelBody, DrawerPanelContent,
  Label, LabelGroup, Menu, MenuContainer, MenuContent, MenuItem, MenuList, MenuToggle, Modal, ModalBody, ModalFooter, ModalHeader,
  Nav, NavGroup, NavItem, NavList, NotificationBadge, Pagination, Radio, SearchInput, Tab, Tabs, TabTitleText,
  Toolbar, ToolbarContent, ToolbarFilter, ToolbarGroup, ToolbarItem, ToggleGroup, ToggleGroupItem, Wizard, WizardHeader, WizardStep,
} from "@patternfly/react-core";
import RhUiAiExperienceIcon from "@patternfly/react-icons/dist/esm/icons/rh-ui-ai-experience-icon";
import { toast } from "@a/data/os-store";
import { Keys, keysOf } from "./ConsoleChrome";
import { ShellShortcutsDialog } from "@shared/shell/keys-shortcuts";
import { SettingsModal } from "@shared/shell/settings-modal";
import { openShell } from "@shared/shell/events";
import { KEYS } from "@shared/shortcuts";
import { HeaderTip } from "./HeaderAction";
import { BookOpenIcon, ClusterIcon, CommentsIcon, ExternalLinkAltIcon, AngleDownIcon as ChevronDownIcon, HomeIcon, InboxIcon, KeyboardIcon, OutlinedQuestionCircleIcon, ServerIcon, ShieldAltIcon } from "@shared/pf/pf-icons";

export function TopBarTools() {
  const [helpOpen, setHelpOpen] = useState(false);
  const [unread, setUnread] = useState(23);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const help = (
    <Menu ref={menuRef} className="hcc-menu" onSelect={(_e, id) => { setHelpOpen(false); if (id === "Keyboard shortcuts") openShell("shortcuts"); else toast({ title: `${id} opens here` }); }}>
      <MenuContent>
        <MenuList>
          <MenuItem itemId="Documentation" icon={<BookOpenIcon />} isExternalLink to="#">Documentation</MenuItem>
          <MenuItem itemId="What's new" icon={<RhUiAiExperienceIcon />}>What's new</MenuItem>
          <MenuItem itemId="Keyboard shortcuts" icon={<KeyboardIcon />}><span className="hcc-item-row">Keyboard shortcuts<Keys keys={keysOf(KEYS.shortcuts)} /></span></MenuItem>
        </MenuList>
        <Divider />
        <MenuList>
          <MenuItem itemId="Support case" icon={<CommentsIcon />}>Open a support case</MenuItem>
          <MenuItem itemId="Status page" icon={<ExternalLinkAltIcon />}>Red Hat status</MenuItem>
        </MenuList>
      </MenuContent>
    </Menu>
  );
  return (
    <div className="hcc-topbar-tools">
      <HeaderTip content={unread ? `Inbox activity, ${unread} unread` : "Inbox activity"}>
        <NotificationBadge
          className="hcc-hdr-action"
          variant={unread ? "unread" : "read"}
          count={unread}
          onClick={() => { setUnread(0); toast({ title: "Inbox activity opens here" }); }}
          aria-label={`Inbox activity, ${unread} unread`}
        />
      </HeaderTip>
      <HeaderTip content="Ask Red Hat"><Button variant="plain" className="pfs-ask hcc-hdr-action" icon={<RhUiAiExperienceIcon />} aria-label="Ask Red Hat" onClick={() => toast({ title: "The Ask panel opens here" })} /></HeaderTip>
      <MenuContainer
        isOpen={helpOpen}
        onOpenChange={setHelpOpen}
        menu={help}
        menuRef={menuRef}
        toggleRef={toggleRef}
        popperProps={{ position: "end", minWidth: "15rem", appendTo: () => document.body }}
        toggle={<HeaderTip content="Help"><MenuToggle ref={toggleRef} variant="plain" className="hcc-hdr-action" icon={<OutlinedQuestionCircleIcon />} onClick={() => setHelpOpen(!helpOpen)} isExpanded={helpOpen} aria-label="Help" /></HeaderTip>}
      />
    </div>
  );
}

export function PageTabs() {
  const [key, setKey] = useState<string | number>(0);
  return (
    <Tabs activeKey={key} onSelect={(_e, k) => setKey(k)} aria-label="Home views" className="hcc-tabs" mountOnEnter>
      <Tab eventKey={0} title={<TabTitleText>Overview</TabTitleText>} />
      <Tab eventKey={1} title={<TabTitleText>Estate</TabTitleText>} />
      <Tab eventKey={2} title={<TabTitleText>Activity <Badge isRead>4</Badge></TabTitleText>} />
    </Tabs>
  );
}

export function SidebarNavSample() {
  const [at, setAt] = useState("home");
  const item = (id: string, text: string, Icon: React.ComponentType, count?: number) => (
    <NavItem key={id} itemId={id} isActive={at === id} icon={<Icon />} onClick={() => setAt(id)} preventDefault to="#">
      <span className="pf-v6-u-display-flex pf-v6-u-align-items-center pf-v6-u-justify-content-space-between pf-v6-u-w-100">{text}{count !== undefined && <span className="hcc-nav-count">{count}</span>}</span>
    </NavItem>
  );
  return (
    <div className="hcc-nav-frame">
      <Nav aria-label="Sample navigation" className="hcc-nav">
        <NavList>
          {item("home", "Home", HomeIcon)}
          {item("inbox", "Inbox", InboxIcon, 21)}
        </NavList>
        <NavGroup title="Fleet">
          {item("systems", "Systems", ServerIcon)}
          {item("clusters", "Clusters", ClusterIcon)}
        </NavGroup>
        <NavGroup title="Security">
          {item("recs", "Recommendations", ShieldAltIcon)}
        </NavGroup>
      </Nav>
    </div>
  );
}

const SEVERITIES = ["Critical", "Important", "Moderate", "Low"];

export function FilterToolbar() {
  const [q, setQ] = useState("");
  const [sev, setSev] = useState<string[]>(["Critical"]);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const flip = (s: string) => setSev((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]));
  const menu = (
    <Menu ref={menuRef} className="hcc-menu" onSelect={(_e, id) => flip(String(id))} selected={sev}>
      <MenuContent>
        <MenuList>{SEVERITIES.map((s) => <MenuItem key={s} itemId={s} hasCheckbox isSelected={sev.includes(s)}>{s}</MenuItem>)}</MenuList>
      </MenuContent>
    </Menu>
  );
  return (
    <Toolbar clearAllFilters={() => { setSev([]); setQ(""); }} className="hcc-toolbar">
      <ToolbarContent>
        <ToolbarItem><div className="hcc-toolbar-search"><SearchInput className="pfk-pill-search" aria-label="Find systems" placeholder="Find systems" value={q} onChange={(_e, v) => setQ(v)} onClear={() => setQ("")} /></div></ToolbarItem>
        <ToolbarGroup variant="filter-group">
          <ToolbarFilter labels={sev} deleteLabel={(_c, l) => flip(String(l))} deleteLabelGroup={() => setSev([])} categoryName="Severity">
            <MenuContainer
              isOpen={open}
              onOpenChange={setOpen}
              menu={menu}
              menuRef={menuRef}
              toggleRef={toggleRef}
              popperProps={{ appendTo: () => document.body }}
              toggle={<MenuToggle ref={toggleRef} className="pfk-filter-toggle" onClick={() => setOpen(!open)} isExpanded={open} badge={sev.length ? <Badge isRead>{sev.length}</Badge> : undefined}>Severity<ChevronDownIcon aria-hidden className="pfk-filter-chevron" /></MenuToggle>}
            />
          </ToolbarFilter>
        </ToolbarGroup>
        <ToolbarItem variant="pagination">
          <Pagination itemCount={164} perPage={perPage} page={page} onSetPage={(_e, p) => setPage(p)} onPerPageSelect={(_e, n) => { setPerPage(n); setPage(1); }} isCompact />
        </ToolbarItem>
      </ToolbarContent>
    </Toolbar>
  );
}

export function SettingsDialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>Open settings</Button>
      <SettingsModal open={open} onClose={() => setOpen(false)} onAllShortcuts={() => { setOpen(false); window.setTimeout(() => openShell("shortcuts"), 0); }} />
    </>
  );
}

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <ShellShortcutsDialog open={open} onClose={onClose} />;
}

export function ShortcutsDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" icon={<KeyboardIcon />} onClick={() => setOpen(true)}>Keyboard shortcuts</Button>
      <ShortcutsDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function PeekPanelDemo() {
  const [open, setOpen] = useState(false);
  const panel = (
    <DrawerPanelContent widths={{ default: "width_50" }} className="hcc-peek">
      <DrawerHead>
        <span className="hcc-peek-kind">System</span>
        <h3 className="hcc-peek-title">rhel-prod-07</h3>
        <DrawerActions><DrawerCloseButton onClick={() => setOpen(false)} /></DrawerActions>
      </DrawerHead>
      <DrawerPanelBody>
        <LabelGroup><Label isCompact variant="outline" className="pfk-lbl" data-tone="important">2 important</Label><Label isCompact variant="outline" className="pfk-lbl" data-kind="tag">env:prod</Label></LabelGroup>
        <DescriptionList isCompact className="hcc-peek-facts">
          <DescriptionListGroup><DescriptionListTerm>OS</DescriptionListTerm><DescriptionListDescription>RHEL 9.4</DescriptionListDescription></DescriptionListGroup>
          <DescriptionListGroup><DescriptionListTerm>Last check-in</DescriptionListTerm><DescriptionListDescription>4 min ago</DescriptionListDescription></DescriptionListGroup>
          <DescriptionListGroup><DescriptionListTerm>Location</DescriptionListTerm><DescriptionListDescription>Dublin</DescriptionListDescription></DescriptionListGroup>
        </DescriptionList>
        <div className="hcc-peek-actions"><Button size="sm">Open</Button><Button size="sm" variant="secondary">Plan fix</Button></div>
      </DrawerPanelBody>
    </DrawerPanelContent>
  );
  return (
    <Drawer isExpanded={open} isInline className="hcc-peek-frame">
      <DrawerContent panelContent={panel}>
        <DrawerContentBody>
          <ul className="hcc-peek-list">
            {["rhel-prod-07", "rhel-prod-08", "rhel-db-02"].map((n) => (
              <li key={n}><Button variant="link" isInline onClick={() => setOpen(true)}>{n}</Button><span>RHEL 9.4 · Dublin</span></li>
            ))}
          </ul>
        </DrawerContentBody>
      </DrawerContent>
    </Drawer>
  );
}

export function PlanFixDemo() {
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState("now");
  const [reboot, setReboot] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Plan fix</Button>
      <Modal isOpen={open} onEscapePress={close} variant="medium" aria-labelledby="hcc-planfix-title" className="pfk-modal hcc-wizard-modal">
        <Wizard
          onClose={close}
          onSave={() => { close(); toast({ title: "Playbook run scheduled" }); }}
          className="hcc-wizard"
          header={<WizardHeader title="Plan fix" titleId="hcc-planfix-title" description="rhel-prod-07 and 2 more systems" onClose={close} closeButtonAriaLabel="Close Plan fix" />}
        >
          <WizardStep name="Fix" id="fix">
            <h3 className="hcc-step-title">Kernel memory leak in kmalloc-256</h3>
            <p className="hcc-step-text">Update the kernel to 5.14.0-427.42 and reboot. Red Hat rates this fix as low risk.</p>
          </WizardStep>
          <WizardStep name="Systems" id="systems">
            {["rhel-prod-07", "rhel-prod-08", "rhel-db-02"].map((n, i) => <Checkbox key={n} id={`sys-${n}`} label={n} description="RHEL 9.4 · Dublin" defaultChecked={i < 2} />)}
          </WizardStep>
          <WizardStep name="When" id="when">
            <Radio id="w-now" name="when" label="Run now" isChecked={when === "now"} onChange={() => setWhen("now")} />
            <Radio id="w-window" name="when" label="In the next maintenance window" description="Sunday 02:00 to 04:00 UTC" isChecked={when === "window"} onChange={() => setWhen("window")} />
            <Checkbox id="reboot" label="Reboot systems when needed" isChecked={reboot} onChange={(_e, c) => setReboot(c)} />
          </WizardStep>
          <WizardStep name="Review" id="review" footer={{ nextButtonText: "Run playbook" }}>
            <DescriptionList isHorizontal isCompact>
              <DescriptionListGroup><DescriptionListTerm>Fix</DescriptionListTerm><DescriptionListDescription>Kernel update</DescriptionListDescription></DescriptionListGroup>
              <DescriptionListGroup><DescriptionListTerm>Systems</DescriptionListTerm><DescriptionListDescription>2</DescriptionListDescription></DescriptionListGroup>
              <DescriptionListGroup><DescriptionListTerm>When</DescriptionListTerm><DescriptionListDescription>{when === "now" ? "Now" : "Next maintenance window"}</DescriptionListDescription></DescriptionListGroup>
              <DescriptionListGroup><DescriptionListTerm>Reboot</DescriptionListTerm><DescriptionListDescription>{reboot ? "When needed" : "No"}</DescriptionListDescription></DescriptionListGroup>
            </DescriptionList>
          </WizardStep>
        </Wizard>
      </Modal>
    </>
  );
}
