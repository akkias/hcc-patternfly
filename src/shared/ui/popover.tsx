"use client"

import * as React from "react"
import { Popover as PfPopover } from "@patternfly/react-core"
import { cn } from "cn"
import { Slot } from "./slot"

type Side = "top" | "bottom" | "left" | "right"
type Align = "start" | "center" | "end"
type ContentProps = Omit<React.ComponentProps<"div">, "children"> & {
  children?: React.ReactNode; side?: Side; align?: Align; sideOffset?: number; collisionPadding?: number
  onOpenAutoFocus?: (e: Event) => void; onCloseAutoFocus?: (e: Event) => void; onInteractOutside?: (e: Event) => void
}
type Ctx = {
  open: boolean; setOpen: (o: boolean) => void
  ref: React.RefObject<HTMLElement | null>
  setContent: (c: ContentProps | null) => void
}
const PopoverCtx = React.createContext<Ctx | null>(null)

function Popover({ children, open: openProp, defaultOpen, onOpenChange }: { children?: React.ReactNode; open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; modal?: boolean }) {
  const [own, setOwn] = React.useState(!!defaultOpen)
  const open = openProp ?? own
  const setOpen = React.useCallback((o: boolean) => { if (openProp === undefined) setOwn(o); onOpenChange?.(o) }, [openProp, onOpenChange])
  const ref = React.useRef<HTMLElement | null>(null)
  const [content, setContent] = React.useState<ContentProps | null>(null)
  const ctx = React.useMemo(() => ({ open, setOpen, ref, setContent }), [open, setOpen])
  const { children: body, side = "bottom", align = "center", className, sideOffset: _o, collisionPadding: _c, onOpenAutoFocus: _f, onCloseAutoFocus: _g, onInteractOutside: _i, ...rest } = content ?? {}
  const position = (align === "center" ? side : `${side}-${align}`) as React.ComponentProps<typeof PfPopover>["position"]
  return (
    <PopoverCtx.Provider value={ctx}>
      {children}
      {content && (
        <PfPopover
          triggerRef={ref as React.RefObject<HTMLElement>}
          isVisible={open}
          shouldOpen={() => setOpen(true)}
          shouldClose={() => setOpen(false)}
          position={position}
          hasNoPadding
          hasAutoWidth
          showClose={false}
          withFocusTrap={false}
          maxWidth="calc(100vw - 1rem)"
          aria-label="Popover"
          bodyContent={<div data-slot="popover-content" {...rest} className={cn("pfk-popover-body", className)}>{body}</div>}
        />
      )}
    </PopoverCtx.Provider>
  )
}

function PopoverTrigger({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const ctx = React.useContext(PopoverCtx)
  const ref = ctx?.ref as React.Ref<HTMLElement>
  const state = { "aria-expanded": !!ctx?.open, "aria-haspopup": "dialog" as const, "data-state": ctx?.open ? "open" : "closed" }
  if (asChild) return <Slot data-slot="popover-trigger" {...state} {...props} ref={ref}>{children}</Slot>
  return <button type="button" data-slot="popover-trigger" {...state} {...props} ref={ref as React.Ref<HTMLButtonElement>}>{children}</button>
}

function PopoverContent(props: ContentProps) {
  const ctx = React.useContext(PopoverCtx)
  React.useEffect(() => { ctx?.setContent(props) })
  React.useEffect(() => () => ctx?.setContent(null), [ctx?.setContent]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

function PopoverAnchor({ asChild, children, ...props }: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const ctx = React.useContext(PopoverCtx)
  const ref = ctx?.ref as React.Ref<HTMLElement>
  if (asChild) return <Slot {...props} ref={ref}>{children}</Slot>
  return <div {...props} ref={ref as React.Ref<HTMLDivElement>}>{children}</div>
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="popover-header" className={cn("pfk-popover-header", className)} {...props} />
}
function PopoverTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <div data-slot="popover-title" className={cn("pfk-popover-title", className)} {...props} />
}
function PopoverDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="popover-description" className={cn("pfk-popover-desc", className)} {...props} />
}

export { Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger }
