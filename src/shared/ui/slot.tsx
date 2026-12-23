"use client"

import * as React from "react"

type AnyProps = Record<string, unknown>

export function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]): React.RefCallback<T> {
  return (node) => {
    for (const r of refs) {
      if (typeof r === "function") r(node)
      else if (r) (r as React.RefObject<T | null>).current = node
    }
  }
}

export function mergeProps(slot: AnyProps, child: AnyProps): AnyProps {
  const out: AnyProps = { ...slot, ...child }
  for (const k of Object.keys(slot)) {
    const a = slot[k]
    const b = child[k]
    if (/^on[A-Z]/.test(k) && typeof a === "function" && typeof b === "function") {
      out[k] = (...args: unknown[]) => { (b as (...x: unknown[]) => void)(...args); (a as (...x: unknown[]) => void)(...args) }
    } else if (k === "className" && a && b) out[k] = `${a} ${b}`
    else if (k === "style" && a && b) out[k] = { ...(a as object), ...(b as object) }
    else if (b === undefined) out[k] = a
  }
  return out
}

export function Slot({ children, ref, ...props }: AnyProps & { children?: React.ReactNode; ref?: React.Ref<HTMLElement> }) {
  if (!React.isValidElement(children)) return <>{children}</>
  const child = children as React.ReactElement<AnyProps & { ref?: React.Ref<HTMLElement> }>
  const merged = mergeProps(props, child.props)
  merged.ref = ref || child.props.ref ? mergeRefs(ref, child.props.ref) : undefined
  return React.cloneElement(child, merged)
}
