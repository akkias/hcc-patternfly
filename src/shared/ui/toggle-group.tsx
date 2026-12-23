"use client"

import * as React from "react"
import { ToggleGroup as PfToggleGroup, ToggleGroupItem as PfToggleGroupItem } from "@patternfly/react-core"
import { cn } from "cn"

type Single = { type: "single"; value?: string; defaultValue?: string; onValueChange?: (v: string) => void }
type Multiple = { type: "multiple"; value?: string[]; defaultValue?: string[]; onValueChange?: (v: string[]) => void }
type GroupProps = (Single | Multiple) & {
  children?: React.ReactNode; className?: string; disabled?: boolean
  variant?: "default" | "outline" | null; size?: "default" | "sm" | "md" | "lg" | null; spacing?: number; orientation?: "horizontal" | "vertical"
  "aria-label"?: string; "aria-labelledby"?: string; id?: string
}
type Ctx = { selected: string[]; toggle: (v: string) => void; disabled?: boolean }
const GroupCtx = React.createContext<Ctx | null>(null)

function ToggleGroup(props: GroupProps) {
  const { children, className, disabled, size, variant, "aria-label": label, "aria-labelledby": labelledBy, id } = props
  const multiple = props.type === "multiple"
  const initial = (multiple ? props.defaultValue ?? [] : props.defaultValue ? [props.defaultValue] : []) as string[]
  const [own, setOwn] = React.useState<string[]>(initial)
  const controlled = props.value !== undefined
  const selected = controlled ? (multiple ? (props.value as string[]) : props.value ? [props.value as string] : []) : own
  const toggle = React.useCallback((v: string) => {
    const on = selected.includes(v)
    const next = multiple ? (on ? selected.filter((x) => x !== v) : [...selected, v]) : on ? [] : [v]
    if (!controlled) setOwn(next)
    if (multiple) (props as Multiple).onValueChange?.(next)
    else (props as Single).onValueChange?.(next[0] ?? "")
  }, [selected, multiple, controlled, props])
  const ctx = React.useMemo(() => ({ selected, toggle, disabled }), [selected, toggle, disabled])

  const arrows = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
    if (!step) return
    const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")]
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (at < 0) return
    e.preventDefault()
    const next = buttons[(at + step + buttons.length) % buttons.length]
    next.focus()
    if (!multiple) next.click()
  }
  return (
    <GroupCtx.Provider value={ctx}>
      <PfToggleGroup
        data-slot="toggle-group"
        id={id}
        aria-label={label}
        aria-labelledby={labelledBy}
        isCompact={size === "sm"}
        className={cn("pfk-seg", size === "md" && "pfk-seg-md", size === "lg" && "pfk-seg-lg", variant === "outline" && "pfk-seg-outline", className)}
        onKeyDown={arrows}
      >
        {children}
      </PfToggleGroup>
    </GroupCtx.Provider>
  )
}

function ToggleGroupItem({ value, children, disabled, className, "aria-label": label, title, ref }: {
  value: string; children?: React.ReactNode; disabled?: boolean; className?: string; "aria-label"?: string; title?: string
  variant?: string | null; size?: string | null; ref?: React.Ref<HTMLButtonElement>
}) {
  const ctx = React.useContext(GroupCtx)
  const id = React.useId()

  React.useEffect(() => {
    if (!ref) return
    const el = document.getElementById(id) as HTMLButtonElement | null
    if (typeof ref === "function") ref(el)
    else (ref as React.RefObject<HTMLButtonElement | null>).current = el
  }, [ref, id])
  return (
    <PfToggleGroupItem
      data-slot="toggle-group-item"
      buttonId={id}
      text={children}
      aria-label={label}
      title={title}
      isSelected={!!ctx?.selected.includes(value)}
      isDisabled={disabled || ctx?.disabled}
      onChange={() => ctx?.toggle(value)}
      className={className}
    />
  )
}

export { ToggleGroup, ToggleGroupItem }
