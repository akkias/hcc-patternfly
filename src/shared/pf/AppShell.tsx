"use client";

import { Page, PageSection, PageSidebar, PageSidebarBody, SkipToContent } from "@patternfly/react-core";
import { Toaster } from "@a/shell/shared/Toaster";
import { ConsoleAnnouncement } from "@shared/announcement/ConsoleAnnouncement";
import { DataToggle } from "@shared/console/DataToggle";
import { GlobalShortcuts } from "@shared/console/GlobalShortcuts";
import { LayoutPreviewBar } from "@shared/console/LayoutPreviewBar";
import { MastheadAppBar, ShellMasthead } from "@shared/shell/Masthead";
import { ShellSidebar } from "@shared/shell/Sidebar";
import { AskDock, ShellContextBar } from "@shared/shell/ContextBar";
import { ShellOverlays } from "@shared/shell/Overlays";
import { PeekPanel } from "@shared/shell/peek-panel";
import { ShellNotificationDrawer, useNotifyOpen } from "@shared/shell/notification-drawer";
import { PfLayoutCrumbs, usePfLayoutGroup } from "@shared/shell/pflayout-crumbs";

export function AppShell({ children }: { children: React.ReactNode }) {
  usePfLayoutGroup("main");
  const notifyOpen = useNotifyOpen();
  return (
    <>
      <ConsoleAnnouncement />
      <Page
        masthead={<ShellMasthead />}
        sidebar={<PageSidebar className="hcc-shell-sb"><PageSidebarBody isFilled className="hcc-shell-sb-body"><ShellSidebar /></PageSidebarBody></PageSidebar>}
        isManagedSidebar
        notificationDrawer={<ShellNotificationDrawer />}
        isNotificationDrawerExpanded={notifyOpen}
        breadcrumb={<PfLayoutCrumbs />}
        isBreadcrumbGrouped
        isContentFilled
        groupProps={{ stickyBase: "top", className: "hcc-pfl-group" }}
        skipToContent={<SkipToContent href="#page-title" onClick={(e) => { e.preventDefault(); (document.getElementById("page-title") ?? document.getElementById("main"))?.focus(); }}>Skip to content</SkipToContent>}
        mainContainerId="main"
        mainAriaLabel="Content"
      >
        <PageSection padding={{ default: "noPadding" }} isFilled>
          <div className="hcc-shell-panel">
            <MastheadAppBar />
            <ShellContextBar />
            <div className="hcc-shell-body">
              <div className="fr-page flex min-h-0 w-full flex-1 flex-col">{children}</div>
              <AskDock />
            </div>
          </div>
        </PageSection>
      </Page>
      <LayoutPreviewBar />
      <DataToggle />
      <GlobalShortcuts />
      <ShellOverlays />
      <PeekPanel />
      <Toaster />
    </>
  );
}
