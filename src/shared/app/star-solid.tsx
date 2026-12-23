"use client";
import type { ComponentProps } from "react";
import { useIconSet } from "@shared/icon-set";
import { StarSolid as SharedStarSolid } from "@shared/icons";
import { cn } from "@shared/utils";

export function StarSolid({ className, ...rest }: ComponentProps<"svg">) {
  const set = useIconSet();
  const extra = set === "phosphor" ? ({ weight: "fill" } as object) : {};
  return <SharedStarSolid className={cn("**:fill-current", className)} {...extra} {...rest} />;
}
