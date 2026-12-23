"use client";

import type { ComponentProps } from "react";
import { useIconSet } from "./icon-set";

const THIN = new Set<string>(["hugeicons", "iconoir", "central"]);
export function ModerateIcon(props: ComponentProps<"svg">) {
  const set = useIconSet();
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={THIN.has(set) ? 1.5 : 2} strokeLinecap="round" strokeLinejoin="round" data-sev-icon="moderate" {...props}>
      <path d="M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41L13.7 2.71a2.41 2.41 0 0 0-3.41 0z" />
      <path d="M12 8v4.5" />
      <path d="M12 16h.01" />
    </svg>
  );
}
