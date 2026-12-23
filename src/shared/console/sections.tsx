"use client";

import type { CheckSection } from "@shared/ComponentCheck";
import { PlatformSelector, SearchAndCommandCenter, UserMenu, WorkspaceSelector } from "./ConsoleChrome";
import { FilterToolbar, PageTabs, PeekPanelDemo, PlanFixDemo, SettingsDialogDemo, ShortcutsDemo, TopBarTools } from "./ConsoleMore";
import { SidebarStage } from "./SidebarSample";
import { ContextBarStage } from "./ContextBar";
import { MastheadStage, PhoneStage } from "./MastheadFrame";
import { FreezeChip, NoteStage, PlanFixButton } from "./ShellExtras";
import { InboxDemo } from "./InboxDemo";

export const navigationSections: CheckSection[] = [
  {
    id: "command-center", title: "Search bar and command center",
    note: "The top bar's field opens the command center; so do Ctrl+K and typing into the field. Scopes narrow the search, Up and Down move through the results with a preview beside them, Enter opens one.",
    rows: [{ label: "Click the field or press Ctrl+K", items: <SearchAndCommandCenter /> }],
  },
  {
    id: "platform-selector", title: "Platform selector",
    note: "Switches between the Console and the three platforms. Starred services and pages follow, then the full catalog.",
    rows: [{ label: "Default", items: <PlatformSelector /> }],
  },
  {
    id: "workspace-selector", title: "Workspace selector",
    note: "Organizations on the left, the chosen organization's workspaces on the right with a search. Read-only workspaces carry a lock. Switching keeps you on the same page.",
    rows: [{ label: "Default", items: <WorkspaceSelector /> }],
  },
  {
    id: "user-menu", title: "User menu",
    note: "Who you are and your organization, then settings, appearance (a flyout), keyboard shortcuts, the demo tools and sign out. It sits at the foot of the sidebar and opens upwards.",
    rows: [{ label: "Default", items: <div className="hcc-user-demo"><UserMenu /></div> }],
  },
  {
    id: "top-bar-tools", title: "Top bar tools",
    note: "The bell shows unread Inbox activity and opens it; Ask opens the assistant; the help menu holds documentation, what's new, shortcuts and support.",
    rows: [{ label: "Bell, Ask and help", items: <TopBarTools /> }],
  },
  {
    id: "sidebar-nav", title: "Sidebar",
    note: "The console's sidebar: the brand and fold button, the workspace, then one place at a time (the console's pages, or a service with a way back), Pinned items that preview on hover, Get started with its progress, Help and the account. Fold it to an icon rail; resting the pointer on the rail slides it out over the page. Drag its right edge to resize, click the edge to fold, double-click to reset.",
    rows: [
      { label: "Console", items: <SidebarStage /> },
      { label: "In a service", items: <SidebarStage service="openshift" /> },
      { label: "Folded", items: <SidebarStage folded /> },
    ],
  },
  {
    id: "context-bar", title: "Context bar and Ask",
    note: "The top of the content panel. Where you are, with a pin for this page, on the left; the search in the middle; on the right the runs you started (with their progress, Stop and Clear finished), Inbox activity and Ask. Ask docks beside the page: suggestions, then a composer that shows the context it will use. While Ask is open the search steps out for a button. With the sidebar folded the path starts with the workspace.",
    rows: [
      { label: "Bar", items: <ContextBarStage /> },
      { label: "Ask open", items: <ContextBarStage ask /> },
      { label: "Sidebar folded", items: <ContextBarStage folded /> },
    ],
  },
  {
    id: "masthead-frame", title: "Masthead frame",
    note: "The Masthead layout's top: the brand, the organization and the workspace, then runs, the change freeze, search, Inbox activity, Ask and the account. Under it, on the page's card, the app bar: the platform switch, the platform's pages as tabs, and a pin for this page.",
    rows: [{ label: "Masthead", items: <MastheadStage /> }],
  },
  {
    id: "phone-menu", title: "Phone menu",
    note: "Below 768px both layouts fold into a bar with the menu button, the logo, search and the account. The menu is the whole sidebar as a sheet over the page; the scrim or Escape closes it.",
    rows: [
      { label: "Closed", items: <PhoneStage /> },
      { label: "Open", items: <PhoneStage open /> },
    ],
  },
  {
    id: "shell-notes", title: "Freeze, Plan fix, return bar and read-only note",
    note: "The change freeze chip says how long until the workspace's next freeze (or how long is left of one) and opens its window. Plan fix reads Fixing with its progress while its run goes, and then opens the run instead of a second plan. The return bar names the page you came from in another service. A read-only workspace says so above every page, and the controls that would change something are off with that reason.",
    rows: [
      { label: "Freeze chip", items: <><FreezeChip /><FreezeChip inHours={0} lastsHours={30} /></> },
      { label: "Plan fix", items: <><PlanFixButton /><PlanFixButton size="sm" /></> },
      { label: "Return bar", items: <NoteStage kind="return" /> },
      { label: "Read-only", items: <NoteStage kind="read-only" /> },
    ],
  },
  {
    id: "inbox", title: "Inbox",
    note: "Everything waiting on a person: Needs decision, Snoozed, Done and Activity; a severity and a service filter; the list beside the detail of the item you picked. The detail leads with Plan fix when there is a fix, else the way to the record, then Mark done and Snooze, with Ask under More. J and K move, E marks done, S snoozes. Each change can be undone from its toast.",
    rows: [{ label: "Inbox", items: <InboxDemo /> }],
  },
  {
    id: "page-tabs", title: "Page tabs",
    note: "A page's own views. One Tab stop; Left and Right move between tabs.",
    rows: [{ label: "Home", items: <div className="hcc-wide"><PageTabs /></div> }],
  },
  {
    id: "filter-toolbar", title: "Filter toolbar",
    note: "Above every list: a search, filters that show what is chosen as chips, and pagination at the end.",
    rows: [{ label: "Systems", items: <div className="hcc-wide"><FilterToolbar /></div> }],
  },
  {
    id: "peek-panel", title: "Peek panel",
    note: "Opens a record beside the list, so you keep your place. Close it or open the full page.",
    rows: [{ label: "Pick a system", items: <div className="hcc-wide"><PeekPanelDemo /></div> }],
  },
  {
    id: "dialogs", title: "Settings, shortcuts and Plan fix",
    note: "The settings dialog, the keyboard shortcuts list, and the Plan fix wizard: choose the fix, the systems and when, then review.",
    rows: [{ label: "Open one", items: <><SettingsDialogDemo /><ShortcutsDemo /><PlanFixDemo /></> }],
  },
];
