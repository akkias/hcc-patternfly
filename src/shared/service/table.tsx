import type React from "react";
import { Table as UITable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@shared/ui/table";
import { cn } from "@shared/utils";

export type Align = "start" | "end";
const endOf = (align?: Align, className?: string) => (align === "end" || /(^|\s)text-right(\s|$)/.test(className ?? "") ? "end" : undefined);

export function Table({ children, label, bare }: { children: React.ReactNode; label: string; bare?: boolean }) {
  return (
    <div data-table-box className={bare ? "min-w-0 overflow-x-auto" : "elev-card overflow-hidden rounded-xl border"}>
      <UITable aria-label={label}>{children}</UITable>
    </div>
  );
}
export { TableHeader as THead, TableBody as TBody };

type ThProps = Omit<React.ComponentProps<"th">, "align"> & { align?: Align };

export function Th({ children, className, align, ...rest }: ThProps) {
  return (
    <TableHead scope="col" data-align={endOf(align, className)} className={cn("text-xs font-medium text-muted-foreground", className)} {...rest}>
      {children}
    </TableHead>
  );
}
type TdProps = Omit<React.ComponentProps<"td">, "align"> & { align?: Align };
export function Td({ children, className, align, ...rest }: TdProps) {
  return (
    <TableCell data-align={endOf(align, className)} className={className} {...rest}>
      {children}
    </TableCell>
  );
}
export function Tr({ children, highlight }: { children: React.ReactNode; highlight?: boolean }) {
  return (
    <TableRow data-state={highlight ? "selected" : undefined} data-highlight={highlight || undefined}>
      {children}
    </TableRow>
  );
}

export { EmptyState } from "@shared/kit/EmptyState";

export function Cell2({ children, detail, className }: { children: React.ReactNode; detail?: React.ReactNode; className?: string }) {
  return (
    <div data-two={detail ? "" : undefined} className={cn("flex min-w-0 flex-col gap-1", className)}>
      <div className="min-w-0">{children}</div>
      {detail && <div className="min-w-0 text-xs font-normal text-muted-foreground">{detail}</div>}
    </div>
  );
}

export function Clip({ children, lines = 1, className }: { children?: React.ReactNode; lines?: 1 | 2; className?: string }) {
  const text = typeof children === "string" ? children : undefined;
  if (text !== undefined && text.trim() === "") return <span className="text-muted-foreground">—</span>;
  return (
    <span
      title={text}
      className={cn("block max-w-prose", lines === 1 ? "truncate" : "line-clamp-2 min-w-52 whitespace-normal [overflow-wrap:anywhere]", className)}
    >
      {children}
    </span>
  );
}

export const linkCls = "font-medium underline-offset-4 hover:underline";

export const idCls = "font-mono font-medium";
