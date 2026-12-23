"use client";

import { SettingsModal, type SettingsSectionId } from "./settings-modal";
import { openShell } from "./events";

export function PreferencesDialog({ open, onClose, section }: { open: boolean; onClose: () => void; section?: SettingsSectionId }) {
  return <SettingsModal open={open} onClose={onClose} section={section} onAllShortcuts={() => openShell("shortcuts")} />;
}
