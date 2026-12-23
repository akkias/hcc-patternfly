"use client"

import * as React from "react"
import { Label } from "@patternfly/react-core"
import { cn } from "cn"

type Variant = "default" | "secondary" | "destructive" | "outline" | "ghost" | "link"

function badgeVariants({ variant = "default" }: { variant?: Variant | null } = {}) {
  const v = variant ?? "default"
  if (v === "ghost" || v === "link") return "pfk-badge-plain"
  return cn(
    "pf-v6-c-label pf-m-compact pfk-badge",
    v === "default" && "pf-m-blue",
    v === "destructive" && "pf-m-red",
    v === "outline" && "pf-m-outline",
  )
}

function Badge({
  className,
  variant = "default",
  asChild: _asChild,
  children,
  ...props
}: React.ComponentProps<"span"> & { variant?: Variant | null; asChild?: boolean }) {
  const v = variant ?? "default"
  if (v === "ghost" || v === "link")
    return <span data-slot="badge" data-variant={v} className={cn("pfk-badge-plain", className)} {...props}>{children}</span>
  return (
    <Label
      data-slot="badge"
      data-variant={v}
      {...(props as object)}
      isCompact
      color={v === "default" ? "blue" : v === "destructive" ? "red" : "grey"}
      variant={v === "outline" ? "outline" : "filled"}
      className={cn("pfk-badge", className)}
    >
      {children}
    </Label>
  )
}

export { Badge, badgeVariants }
