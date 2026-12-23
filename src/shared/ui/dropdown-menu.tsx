"use client"

import * as React from "react"
import { Divider, Dropdown, DropdownItem, DropdownList, Menu, MenuContent, MenuList } from "@patternfly/react-core"
import { cn } from "cn"
import { Slot } from "./slot"

type Side = "top" | "bottom" | "left" | "right"
type Align = "start" | "center" | "end"
type ContentProps = { children?: React.ReactNode; side?: Side; align?: Align; sideOffset?: number; alignOffset?: number; className?: string; collisionPadding?: number; onCloseAutoFocus?: (e: Event) => void; onKeyDown?: React.KeyboardEventHandler; loop?: boolean }
type Ctx = { open: boolean; setOpen: (o: boolean) => void; ref: React.RefObject<HTMLElement | null>; setContent: (c: ContentProps | null) => void }
const MenuCtx = React.createContext<Ctx | null>(null)

type SelectEvent = Event
const selectEvent = (): SelectEvent => new Event("select", { cancelable: true })

function DropdownMenu({ children, open: openProp, defaultOpen, onOpenChange }: { children?: React.ReactNode; open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; modal?: boolean; dir?: string }) {
  const [own, setOwn] = React.useState(!!defaultOpen)
  const open = openProp ?? own
  const setOpen = React.useCallback((o: boolean) => { if (openProp === undefined) setOwn(o); onOpenChange?.(o) }, [openProp, onOpenChange])
  const ref = React.useRef<HTMLElement | null>(null)
  const [content, setContent] = React.useState<ContentProps | null>(null)
  const ctx = React.useMemo(() => ({ open, setOpen, ref, setContent }), [open, setOpen])
  const side = content?.side ?? "bottom"
  const align = content?.align ?? "start"
  const rem = (cls: string) => { const m = new RegExp(`(?:^|\\s)${cls}-(\\d+(?:\\.\\d+)?)(?:\\s|$)`).exec(content?.className ?? ""); return m ? `${Number(m[1]) / 4}rem` : undefined }
  const width = rem("w") ?? rem("min-w")
  return (
    <MenuCtx.Provider value={ctx}>
      {children}
      {content && (
        <Dropdown
          isOpen={open}
          onOpenChange={setOpen}
          toggle={{ toggleRef: ref as React.RefObject<HTMLButtonElement | null>, toggleNode: null }}
          shouldFocusToggleOnSelect
          className="pfk-dd"
          popperProps={{
            appendTo: () => document.body,
            position: align === "end" ? "right" : align === "center" ? "center" : "left",
            direction: side === "top" ? "up" : "down",
            minWidth: width,
            preventOverflow: true,
          }}
          onKeyDown={content.onKeyDown}
        >
          <DropdownList>{content.children}</DropdownList>
        </Dropdown>
      )}
    </MenuCtx.Provider>
  )
}

function DropdownMenuTrigger({ asChild, children, onClick, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const ctx = React.useContext(MenuCtx)
  const ref = ctx?.ref as React.Ref<HTMLElement>
  const state = { "aria-expanded": !!ctx?.open, "aria-haspopup": "menu" as const, "data-state": ctx?.open ? "open" : "closed" }
  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => { onClick?.(e); if (!e.defaultPrevented) ctx?.setOpen(!ctx.open) }
  if (asChild) return <Slot data-slot="dropdown-menu-trigger" {...state} {...props} onClick={toggle} ref={ref}>{children}</Slot>
  return <button type="button" data-slot="dropdown-menu-trigger" {...state} {...props} onClick={toggle} ref={ref as React.Ref<HTMLButtonElement>}>{children}</button>
}

function DropdownMenuContent(props: ContentProps) {
  const ctx = React.useContext(MenuCtx)
  React.useEffect(() => { ctx?.setContent(props) })
  React.useEffect(() => () => ctx?.setContent(null), [ctx?.setContent]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

function DropdownMenuPortal({ children }: { children?: React.ReactNode }) { return <>{children}</> }
function DropdownMenuGroup({ children }: { children?: React.ReactNode; className?: string }) { return <>{children}</> }

function DropdownMenuLabel({ className, children }: { className?: string; inset?: boolean; children?: React.ReactNode }) {
  return <li role="presentation" data-slot="dropdown-menu-label" className={cn("pf-v6-c-menu__group-title pfk-dd-label", className)}>{children}</li>
}

function DropdownMenuSeparator({ className }: { className?: string }) {
  return <Divider component="li" className={className} />
}

function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="dropdown-menu-shortcut" className={cn("pfk-dd-shortcut", className)} {...props} />
}

type ItemProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  onSelect?: (e: SelectEvent) => void; disabled?: boolean; inset?: boolean; asChild?: boolean; variant?: "default" | "destructive"; textValue?: string
}

function Item({ onSelect, onClick, disabled, inset, asChild, variant, children, className, textValue: _t, selected, ...rest }: ItemProps & { selected?: boolean }) {
  const ctx = React.useContext(MenuCtx)
  const child = asChild && React.isValidElement(children) ? (children as React.ReactElement<{ children?: React.ReactNode }>) : null
  const component = React.useMemo(
    () => (child ? (p: Record<string, unknown>) => React.cloneElement(child, p) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [child?.type, child?.key],
  )
  const select = (e: React.MouseEvent) => {
    onClick?.(e as React.MouseEvent<HTMLDivElement>)
    const ev = selectEvent()
    onSelect?.(ev)
    if (!ev.defaultPrevented && !e.defaultPrevented) ctx?.setOpen(false)
  }
  const { ref: _r, ...pass } = rest as typeof rest & { ref?: unknown }
  return (
    <DropdownItem
      {...(pass as object)}
      {...(child ? (({ children: _c, ...p }) => p)(child.props as Record<string, unknown>) : {})}
      component={component as React.ComponentProps<typeof DropdownItem>["component"]}
      isDisabled={disabled}
      isDanger={variant === "destructive"}
      isSelected={selected}
      onClick={select}
      className={cn("pfk-dd-item", inset && "pfk-dd-inset", className)}
    >
      {child ? child.props.children : children}
    </DropdownItem>
  )
}

function DropdownMenuItem(props: ItemProps) {
  return <Item data-slot="dropdown-menu-item" {...props} />
}

function DropdownMenuCheckboxItem({ checked, onCheckedChange, onSelect, ...props }: ItemProps & { checked?: boolean | "indeterminate"; onCheckedChange?: (c: boolean) => void }) {
  return (
    <Item
      data-slot="dropdown-menu-checkbox-item"
      aria-checked={checked === "indeterminate" ? "mixed" : !!checked}
      selected={checked === true}
      onSelect={(e) => { onCheckedChange?.(checked !== true); onSelect?.(e) }}
      {...props}
    />
  )
}

const RadioCtx = React.createContext<{ value?: string; onValueChange?: (v: string) => void } | null>(null)
function DropdownMenuRadioGroup({ value, onValueChange, children }: { value?: string; onValueChange?: (v: string) => void; children?: React.ReactNode; className?: string }) {
  return <RadioCtx.Provider value={{ value, onValueChange }}>{children}</RadioCtx.Provider>
}
function DropdownMenuRadioItem({ value, onSelect, ...props }: ItemProps & { value: string }) {
  const group = React.useContext(RadioCtx)
  return (
    <Item
      data-slot="dropdown-menu-radio-item"
      aria-checked={group?.value === value}
      selected={group?.value === value}
      onSelect={(e) => { group?.onValueChange?.(value); onSelect?.(e) }}
      {...props}
    />
  )
}

type Part = React.ReactElement<{ children?: React.ReactNode; className?: string }>
function findPart(node: React.ReactNode, type: unknown): Part | null {
  let found: Part | null = null
  React.Children.forEach(node, (c) => {
    if (found || !React.isValidElement(c)) return
    if (c.type === type) found = c as Part
    else found = findPart((c.props as { children?: React.ReactNode }).children, type)
  })
  return found
}
function DropdownMenuSub({ children }: { children?: React.ReactNode; open?: boolean; onOpenChange?: (o: boolean) => void }) {
  const trigger = findPart(children, DropdownMenuSubTrigger)
  const content = findPart(children, DropdownMenuSubContent)
  const id = React.useId()
  return (
    <DropdownItem
      itemId={id}
      className={cn("pfk-dd-item", trigger?.props.className)}
      flyoutMenu={
        <Menu id={`${id}-menu`} containsFlyout className={cn("pfk-dd", content?.props.className)}>
          <MenuContent><MenuList>{content?.props.children}</MenuList></MenuContent>
        </Menu>
      }
    >
      {trigger?.props.children}
    </DropdownItem>
  )
}
function DropdownMenuSubTrigger(_: { children?: React.ReactNode; className?: string; inset?: boolean }) { return null }
function DropdownMenuSubContent(_: { children?: React.ReactNode; className?: string; sideOffset?: number; alignOffset?: number }) { return null }

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
