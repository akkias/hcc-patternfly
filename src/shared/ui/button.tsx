"use client"

import * as React from "react"
import { Button as PfButton } from "@patternfly/react-core"
import { cn } from "cn"

type Variant = "default" | "outline" | "secondary" | "ghost" | "destructive" | "link"
type Size = "default" | "xs" | "sm" | "md" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-md" | "icon-lg"

function buttonVariants({ variant = "default", size = "default", className }: { variant?: Variant | null; size?: Size | null; className?: string } = {}) {
  const v = variant ?? "default"
  const s = size ?? "default"
  const mods: string[] = ["pf-v6-c-button", "pfk-btn", `pf-m-${pfVariant(v, s)}`]
  if (v === "destructive") mods.push("pf-m-danger")
  if (s.startsWith("icon")) mods.push("pfk-icon")
  else if (v === "ghost") mods.push("pfk-ghost")
  if (s === "xs" || s === "sm" || s === "icon-xs" || s === "icon-sm") mods.push("pf-m-small")
  if (s === "lg" || s === "icon-lg") mods.push("pf-m-display-lg")
  if (s === "xs" || s === "icon-xs") mods.push("pfk-xs")
  if (s === "md" || s === "icon-md") mods.push("pfk-md")
  return cn(mods.join(" "), className)
}

type PfVariant = "primary" | "secondary" | "tertiary" | "link" | "plain"
function pfVariant(v: Variant, s: Size): PfVariant {
  if (s.startsWith("icon")) return v === "default" ? "primary" : v === "outline" ? "tertiary" : v === "secondary" || v === "destructive" ? "secondary" : "plain"
  return v === "default" ? "primary" : v === "outline" ? "tertiary" : v === "secondary" || v === "destructive" ? "secondary" : v === "link" ? "link" : "plain"
}

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  disabled,
  type,
  children,
  ...props
}: React.ComponentProps<"button"> & {
  variant?: Variant | null
  size?: Size | null
  asChild?: boolean
}) {
  const v = variant ?? "default"
  const s = size ?? "default"
  const ariaDisabled = props["aria-disabled"] === true || props["aria-disabled"] === "true"
  const child = asChild && React.isValidElement(children) ? (children as React.ReactElement<{ children?: React.ReactNode }>) : null
  const component = React.useMemo(
    () => (child ? (p: Record<string, unknown>) => React.cloneElement(child, p) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [child?.type, child?.key],
  )
  const iconOnly = s.startsWith("icon")
  const childProps = child ? (child.props as Record<string, unknown>) : {}
  const content = child ? child.props.children : children
  return (
    <PfButton
      data-slot="button"
      data-variant={v}
      data-size={s}
      {...(child ? (({ children: _c, ...rest }) => rest)(childProps) : {})}
      {...(props as object)}
      component={component as React.ComponentProps<typeof PfButton>["component"]}
      variant={pfVariant(v, s)}
      isDanger={v === "destructive"}
      isInline={false}
      size={s === "xs" || s === "sm" || s === "icon-xs" || s === "icon-sm" ? "sm" : s === "lg" || s === "icon-lg" ? "lg" : undefined}
      isDisabled={!!disabled && !ariaDisabled}
      isAriaDisabled={ariaDisabled}
      type={child ? undefined : ((type ?? "submit") as "submit" | "button" | "reset")}
      className={cn("pfk-btn", iconOnly && "pfk-icon", v === "ghost" && !iconOnly && "pfk-ghost", (s === "xs" || s === "icon-xs") && "pfk-xs", (s === "md" || s === "icon-md") && "pfk-md", className)}
      icon={iconOnly ? content : undefined}
    >
      {iconOnly ? null : content}
    </PfButton>
  )
}

export { Button, buttonVariants }
