"use client"

import * as React from "react"
import { EmptyState, EmptyStateActions, EmptyStateBody, EmptyStateFooter } from "@patternfly/react-core"
import { cn } from "cn"

function Empty({ className, children, role, ...props }: React.ComponentProps<"div">) {
  return (
    <EmptyState {...(props as object)} data-slot="empty" variant="sm" className={cn("pfk-empty", className)}>
      {role ? <div role={role} className="pfk-empty-live">{children}</div> : children}
    </EmptyState>
  )
}

function EmptyHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="empty-header" className={cn("pf-v6-c-empty-state__header", className)} {...props} />
}

function EmptyMedia({ className, variant: _v, ...props }: React.ComponentProps<"div"> & { variant?: "default" | "icon" | null }) {
  return <div data-slot="empty-icon" className={cn("pf-v6-c-empty-state__icon", className)} {...props} />
}

function EmptyTitle({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="empty-title" className={cn("pf-v6-c-empty-state__title", className)} {...props}>
      <h2 className="pf-v6-c-empty-state__title-text">{children}</h2>
    </div>
  )
}

function EmptyDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <EmptyStateBody data-slot="empty-description" className={className} {...(props as object)} />
}

function EmptyContent({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <EmptyStateFooter data-slot="empty-content" className={className} {...(props as object)}>
      <EmptyStateActions>{children}</EmptyStateActions>
    </EmptyStateFooter>
  )
}

export { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia }
