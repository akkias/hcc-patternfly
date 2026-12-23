"use client";

import { useSyncExternalStore } from "react";
import { DescriptionList, DescriptionListDescription, DescriptionListGroup, DescriptionListTerm, Grid, GridItem, Modal, ModalBody, ModalHeader, Title } from "@patternfly/react-core";
import { Keys, keysOf } from "@shared/console/ConsoleChrome";
import { shortcutGroups } from "@shared/shortcuts";

export type ShellLayout = "sidebar" | "masthead" | "pf";

const subscribe = (fn: () => void) => { window.addEventListener("hcc-appearance", fn); return () => window.removeEventListener("hcc-appearance", fn); };
const read = (): ShellLayout => { const v = document.documentElement.dataset.shell; return v === "masthead" || v === "pf" ? v : "sidebar"; };

export function useShellLayout(): ShellLayout {
  return useSyncExternalStore(subscribe, read, () => "sidebar");
}

export const shellShortcutGroups = (layout: ShellLayout) => shortcutGroups({ sidebar: layout !== "masthead", records: false, inbox: false });

export function ShellShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const layout = useShellLayout();
  return (
    <Modal isOpen={open} onClose={onClose} variant="medium" aria-labelledby="hcc-keys-title" aria-describedby="hcc-keys-desc" className="pfk-modal hcc-keys-dialog">
      <ModalHeader title="Keyboard shortcuts" labelId="hcc-keys-title" descriptorId="hcc-keys-desc"
        description="Single keys work whenever you are not typing in a field. On a Mac, use Cmd for Ctrl." />
      <ModalBody>
        <Grid hasGutter md={6}>
          {shellShortcutGroups(layout).map(([title, rows]) => (
            <GridItem key={title}>
              <Title headingLevel="h3" size="md" className="pfs-shortcut-title pf-v6-u-font-size-xs pf-v6-u-text-color-subtle">{title}</Title>
              <DescriptionList isHorizontal isCompact className="hcc-shortcuts">
                {rows.map(([what, keys]) => (
                  <DescriptionListGroup key={what}>
                    <DescriptionListTerm>{what}</DescriptionListTerm>
                    <DescriptionListDescription><Keys keys={keysOf(keys)} /></DescriptionListDescription>
                  </DescriptionListGroup>
                ))}
              </DescriptionList>
            </GridItem>
          ))}
        </Grid>
      </ModalBody>
    </Modal>
  );
}
