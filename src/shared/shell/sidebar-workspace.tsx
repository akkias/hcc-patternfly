"use client";

import { ShellWorkspaceSelector } from "./workspace-selector";

export { inWorkspace, wsInitials } from "./workspace-selector";

export function ShellWorkspaceMenu({ rail, onOpenChange }: { ws?: string; rail?: boolean; onOpenChange?: (open: boolean) => void }) {
  return <ShellWorkspaceSelector variant={rail ? "rail" : "sidebar"} onOpenChange={onOpenChange} />;
}
