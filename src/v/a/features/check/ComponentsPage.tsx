"use client";

import { ArrowRight, Download, MoreHoriz, Plus, Settings, Trash } from "@a/components/icons";
import { Button } from "@a/components/ui/button";
import { Spinner } from "@a/components/ui/spinner";
import { toast } from "@a/data/os-store";
import { componentGroups } from "@shared/components-groups";
import { AppearanceBar } from "@shared/console/AppearanceBar";
import { ComponentCheck, type CheckSection } from "@shared/ComponentCheck";
import { buttonsSection } from "@shared/buttons-section";
import { elevationSection } from "@shared/Elevation";
import { labelSections } from "@shared/Labels";
import { SeverityBadge } from "@a/components/app/status";
import { Tag } from "@a/features/service/common";
import { AlertActions, AlertBars, AlertDismissible, AlertInline, AlertPlain, AlertTitles, AlertToast, DrawerLeft, DrawerSizes } from "./demos";

const buttons = buttonsSection({ Button, Spinner, icons: { Plus, Download, Settings, Trash, ArrowRight, MoreHoriz } });

const alerts: CheckSection = {
  id: "alerts",
  title: "Alerts",
  note: "Each alert pairs a status icon with a hidden word that screen readers hear first, such as \"Danger alert:\". Inline alerts are for pages; the bar is for a small one-line notice at the top of a list, form, card or drawer; plain has no box, for messages inside a form.",
  rows: [
    { label: "Inline", items: <AlertInline /> },
    { label: "Title only", items: <AlertTitles /> },
    { label: "With actions", items: <AlertActions /> },
    { label: "Dismissible", items: <AlertDismissible /> },
    { label: "Bar", items: <AlertBars /> },
    { label: "Plain", items: <AlertPlain /> },
    { label: "Toast", items: <AlertToast /> },
  ],
};

const drawers: CheckSection = {
  id: "drawers",
  title: "Drawer",
  note: "A side panel over the page. It traps focus, closes on Esc and returns focus to its button. Small is 24 rem, medium 28 rem and large 36 rem; on a phone it takes the full width.",
  rows: [
    { label: "Right side", items: <DrawerSizes /> },
    { label: "Left side", items: <DrawerLeft /> },
  ],
};

const labels = labelSections({
  severity: <>{(["critical", "important", "moderate", "low"] as const).map((s) => <SeverityBadge key={s} severity={s} />)}</>,
  tags: <><Tag>env:prod</Tag><Tag>rhel-9.4</Tag><Tag>team:platform</Tag></>,
});

const elevation = elevationSection({
  flat: "Cards and framed panels on the Briefing, Operations and service pages, tables, the sidebar, the top bar and the header bar, and tooltips. A border separates them.",
  sm: "Standalone panels (light mode), the selected segment in segmented controls (Operations grouping, notification filters, the Settings dialog), the search buttons in the top bar and header bar, the sidebar footer button, and the switch thumb.",
  md: "Every dropdown menu (select lists, account, workspace, platform and help menus, row actions), popovers and hover cards, toasts, the dev-only data toggle pill, and a dashboard widget while it is being dragged.",
  lg: "The Settings dialog, the command palette (Ctrl+K), the notifications drawer, the assistant and peek panels, and the drawers on this page.",
  edges: "Not used in this shell. Drawers float with an inset and take the full lg shadow instead of an edge form.",
});

export function ComponentsPage() {
  return (
    <div className="mx-auto w-full max-w-(--content-max-w) px-(--page-gutter) py-6">
      <h1 id="page-title" tabIndex={-1} className="text-2xl font-semibold outline-none">Components</h1>
      <AppearanceBar />
      <div className="mt-4"><ComponentCheck kit="shadcn" groups={componentGroups({ buttons, alerts, drawers, labels, elevation, toast })} /></div>
    </div>
  );
}
