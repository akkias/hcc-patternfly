"use client"

import * as React from "react"
import { Tooltip as PfTooltip } from "@patternfly/react-core"
import { Slot } from "./slot"

type Side = "top" | "bottom" | "left" | "right"
type Ctx = { ref: React.RefObject<HTMLElement | null>; setContent: (c: React.ReactNode) => void; setSide: (s: Side) => void; setClassName: (c?: string) => void }
const TooltipCtx = React.createContext<Ctx | null>(null)

function TooltipProvider({ children }: { children?: React.ReactNode; delayDuration?: number; skipDelayDuration?: number }) {
  return <>{children}</>
}

function Tooltip({ children, open, delayDuration }: { children?: React.ReactNode; open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; delayDuration?: number }) {
  const ref = React.useRef<HTMLElement | null>(null)
  const [content, setContent] = React.useState<React.ReactNode>(null)
  const [side, setSide] = React.useState<Side>("top")
  const [className, setClassName] = React.useState<string | undefined>()
  const ctx = React.useMemo(() => ({ ref, setContent, setSide, setClassName }), [])
  return (
    <TooltipCtx.Provider value={ctx}>
      {children}
      {content !== null && content !== undefined && content !== false && (
        <PfTooltip triggerRef={ref} content={content} position={side} isVisible={open} entryDelay={delayDuration ?? 300} className={className} />
      )}
    </TooltipCtx.Provider>
  )
}

function TooltipTrigger({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const ctx = React.useContext(TooltipCtx)
  const ref = ctx?.ref as React.Ref<HTMLElement>
  if (asChild) return <Slot data-slot="tooltip-trigger" {...props} ref={ref}>{children}</Slot>
  return <button type="button" data-slot="tooltip-trigger" {...props} ref={ref as React.Ref<HTMLButtonElement>}>{children}</button>
}

function TooltipContent({ children, side = "top", className }: { children?: React.ReactNode; side?: Side; sideOffset?: number; align?: string; className?: string; hidden?: boolean }) {
  const ctx = React.useContext(TooltipCtx)
  React.useEffect(() => {
    ctx?.setContent(children)
    ctx?.setSide(side)
    ctx?.setClassName(className)
  }, [ctx, children, side, className])
  React.useEffect(() => () => ctx?.setContent(null), [ctx])
  return null
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
