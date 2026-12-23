"use client"

import * as React from "react"
import { Caption, Table as PfTable, Tbody, Td, Tfoot, Th, Thead, Tr } from "@patternfly/react-table/dist/esm/components/Table"
import { cn } from "cn"

type Html<T extends keyof React.JSX.IntrinsicElements> = React.ComponentProps<T>

function Table({ className, ...props }: Html<"table">) {
  return (
    <div data-slot="table-container" className="pfc-table-wrap">
      <PfTable data-slot="table" variant="compact" className={cn("pfc-table", className)} {...(props as object)} />
    </div>
  )
}

function TableHeader({ className, ...props }: Html<"thead">) {
  return <Thead data-slot="table-header" className={className} {...(props as object)} />
}

function TableBody({ className, ...props }: Html<"tbody">) {
  return <Tbody data-slot="table-body" className={className} {...(props as object)} />
}

function TableFooter({ className, ...props }: Html<"tfoot">) {
  return <Tfoot data-slot="table-footer" className={className} {...(props as object)} />
}

function TableRow({ className, ...props }: Html<"tr">) {
  const selected = props["aria-selected"] === true || (props as { "data-state"?: string })["data-state"] === "selected"
  return <Tr data-slot="table-row" isRowSelected={selected} className={className} {...(props as object)} />
}

function TableHead({ className, ...props }: Html<"th">) {
  return <Th data-slot="table-head" className={className} {...(props as object)} />
}

function TableCell({ className, ...props }: Html<"td">) {
  return <Td data-slot="table-cell" className={className} {...(props as object)} />
}

function TableCaption({ className, ...props }: Html<"caption">) {
  return <Caption data-slot="table-caption" className={className} {...(props as object)} />
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption }
