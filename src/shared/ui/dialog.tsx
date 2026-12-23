"use client"

import * as React from "react"
import { Modal, ModalBody, ModalFooter } from "@patternfly/react-core"
import { cn } from "cn"
import { Slot } from "./slot"

type Ctx = { open: boolean; setOpen: (o: boolean) => void; titleId: string; descId: string }
const DialogCtx = React.createContext<Ctx | null>(null)

function Dialog({ children, open: openProp, defaultOpen, onOpenChange }: { children?: React.ReactNode; open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; modal?: boolean }) {
  const [own, setOwn] = React.useState(!!defaultOpen)
  const open = openProp ?? own
  const setOpen = React.useCallback((o: boolean) => { if (openProp === undefined) setOwn(o); onOpenChange?.(o) }, [openProp, onOpenChange])
  const id = React.useId()
  const ctx = React.useMemo(() => ({ open, setOpen, titleId: `${id}-title`, descId: `${id}-desc` }), [open, setOpen, id])
  return <DialogCtx.Provider value={ctx}>{children}</DialogCtx.Provider>
}

function DialogTrigger({ asChild, children, onClick, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const ctx = React.useContext(DialogCtx)
  const open = (e: React.MouseEvent<HTMLButtonElement>) => { onClick?.(e); if (!e.defaultPrevented) ctx?.setOpen(true) }
  if (asChild) return <Slot data-slot="dialog-trigger" {...props} onClick={open}>{children}</Slot>
  return <button type="button" data-slot="dialog-trigger" {...props} onClick={open}>{children}</button>
}

function DialogClose({ asChild, children, onClick, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const ctx = React.useContext(DialogCtx)
  const close = (e: React.MouseEvent<HTMLButtonElement>) => { onClick?.(e); if (!e.defaultPrevented) ctx?.setOpen(false) }
  if (asChild) return <Slot data-slot="dialog-close" {...props} onClick={close}>{children}</Slot>
  return <button type="button" data-slot="dialog-close" {...props} onClick={close}>{children}</button>
}

function DialogPortal({ children }: { children?: React.ReactNode }) { return <>{children}</> }
function DialogOverlay() { return null }

const WIDTHS: Record<string, string> = { sm: "24rem", md: "28rem", lg: "32rem", xl: "36rem", "2xl": "42rem", "3xl": "48rem", "4xl": "56rem", "5xl": "64rem", "6xl": "72rem" }

function DialogContent({ className, children, showCloseButton = true, onEscapeKeyDown, onOpenAutoFocus: _o, onCloseAutoFocus: _c, onInteractOutside: _i, onPointerDownOutside: _p, ...props }: React.ComponentProps<"div"> & {
  showCloseButton?: boolean; onEscapeKeyDown?: (e: KeyboardEvent) => void
  onOpenAutoFocus?: (e: Event) => void; onCloseAutoFocus?: (e: Event) => void; onInteractOutside?: (e: Event) => void; onPointerDownOutside?: (e: Event) => void
}) {
  const ctx = React.useContext(DialogCtx)
  const width = WIDTHS[/(?:^|\s)(?:sm:)?max-w-(\w+)/.exec(className ?? "")?.[1] ?? "md"] ?? WIDTHS.md
  const flush = /(?:^|\s)p-0(?:\s|$)/.test(className ?? "")

  const parts: React.ReactNode[] = []
  let body: React.ReactNode[] = []
  const flushBody = () => { if (body.length) parts.push(<ModalBody key={`b${parts.length}`} className={cn("pfk-modal-body", flush && "pfk-modal-flush")}>{body}</ModalBody>); body = [] }
  React.Children.toArray(children).forEach((c) => {
    if (React.isValidElement(c) && (c.type === DialogHeader || c.type === DialogFooter)) { flushBody(); parts.push(c) }
    else body.push(c)
  })
  flushBody()
  return (
    <Modal
      isOpen={!!ctx?.open}
      onClose={showCloseButton ? () => ctx?.setOpen(false) : undefined}
      onEscapePress={(e) => { onEscapeKeyDown?.(e); if (!e.defaultPrevented) ctx?.setOpen(false) }}
      width={width}
      aria-labelledby={ctx?.titleId}
      aria-describedby={ctx?.descId}
      className={cn("pfk-modal", className)}
      {...(props as object)}
    >
      <div data-slot="dialog-content" className="pfk-modal-content">{parts}</div>
    </Modal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <header data-slot="dialog-header" className={cn("pf-v6-c-modal-box__header", className)} {...props} />
}

function DialogFooter({ className, showCloseButton = false, children, ...props }: React.ComponentProps<"div"> & { showCloseButton?: boolean }) {
  const ctx = React.useContext(DialogCtx)
  return (
    <ModalFooter data-slot="dialog-footer" className={className} {...(props as object)}>
      {children}
      {showCloseButton && <button type="button" className="pf-v6-c-button pf-m-tertiary pfk-btn" onClick={() => ctx?.setOpen(false)}>Close</button>}
    </ModalFooter>
  )
}

function DialogTitle({ className, children, ...props }: React.ComponentProps<"h2">) {
  const ctx = React.useContext(DialogCtx)
  return (
    <h1 data-slot="dialog-title" id={ctx?.titleId} className={cn("pf-v6-c-modal-box__title", className)} {...props}>
      <span className="pf-v6-c-modal-box__title-text">{children}</span>
    </h1>
  )
}

function DialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  const ctx = React.useContext(DialogCtx)
  return <div data-slot="dialog-description" id={ctx?.descId} className={cn("pf-v6-c-modal-box__description", className)} {...props} />
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger }
