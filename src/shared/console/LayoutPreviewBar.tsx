"use client";

import { useEffect, useState } from "react";
import { Button } from "@patternfly/react-core";
import { SHELLS, endPreview, keepPreview, previewShell, type ShellId } from "@shared/appearance";

export function LayoutPreviewBar() {
  const [shell, setShell] = useState<ShellId | undefined>();
  useEffect(() => {
    const read = () => setShell(previewShell());
    read();
    window.addEventListener("hcc-appearance", read);
    return () => window.removeEventListener("hcc-appearance", read);
  }, []);
  if (!shell) return null;
  const name = SHELLS.find((s) => s.id === shell)?.name ?? shell;
  return (
    <div className="pfk-lpv" role="region" aria-label="Layout preview">
      <span className="pfk-lpv-text" role="status">Previewing <b>{name}</b>. Your own layout is unchanged.</span>
      <Button size="sm" variant="secondary" className="pf-v6-u-flex-shrink-0" onClick={endPreview}>Back to mine</Button>
      <Button size="sm" variant="primary" className="pf-v6-u-flex-shrink-0" onClick={keepPreview}>Keep this layout</Button>
    </div>
  );
}
