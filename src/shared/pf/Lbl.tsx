"use client";

import type React from "react";
import { Label } from "@patternfly/react-core";
import { cn } from "@shared/utils";

export type LblTone = "critical" | "important" | "moderate" | "low" | "warning" | "success" | "info" | "new" | "neutral";

export function Lbl({ tone = "neutral", kind, icon, title, className, children, ...rest }: {
  tone?: LblTone; kind?: "tag" | "count"; icon?: React.ReactNode; title?: string; className?: string; children?: React.ReactNode
} & Omit<React.HTMLAttributes<HTMLSpanElement>, "color">) {
  const mark = icon ?? (kind || tone === "new" ? undefined : <span aria-hidden className="pfk-lbl-dot" />);
  return (
    <Label
      {...(rest as object)}
      isCompact
      variant="outline"
      data-tone={tone}
      data-kind={kind}
      title={title}
      icon={mark}
      className={cn("pfk-lbl", className)}
    >
      {children}
    </Label>
  );
}
