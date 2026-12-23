import Link from "next/link";
import { TabsPill } from "@shared/transitions";
import { LayoutGrid, List } from "@a/components/icons";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/button";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@shared/ui/item";
import { TableHead } from "@shared/ui/table";
import { PageHead } from "@shared/service/record";
import { describeLocation } from "@a/lib/nav";
import { cn, num } from "@a/lib/utils";
import { MoreChips } from "./more-chips";
import { Lbl } from "@shared/pf/Lbl";

export { Table, THead, TBody, Th, Td, Tr, EmptyState, Cell2, Clip, linkCls, idCls } from "@shared/service/table";
export { PageHead, RecordHeader, ServiceOverview as OverviewPage, type QuickLink } from "@shared/service/record";
export { DataTable, RecordTable, useLiveQuery, type Column, type Facet } from "@shared/service/data-table";
export { affectedText, durationText, oneOf, rebootText, shortDate, shortDateTime } from "@shared/service/format";

export function PageHeader({
  pathname,
  title,
  eyebrow,
  meta,
  actions,
}: {
  pathname: string;
  query?: Record<string, string | string[] | undefined>;
  title?: React.ReactNode;
  eyebrow?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}) {

  return <PageHead title={title ?? describeLocation(pathname).title} eyebrow={eyebrow} meta={meta} actions={actions} />;
}

export function Body({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-8 px-(--page-gutter) pb-10 ", className)}>{children}</div>;
}

export function FilterChips({
  base,
  param,
  value,
  options,
  keep,
  label,
  max = 8,
}: {
  base: string;
  param: string;
  value?: string;
  options: { value: string; label: string; count?: number }[];
  keep?: Record<string, string | undefined>;
  label: string;
  max?: number;
}) {
  const href = (v?: string) => {
    const q = new URLSearchParams();
    Object.entries(keep ?? {}).forEach(([k, val]) => val && k !== param && q.set(k, val));
    if (v) q.set(param, v);
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  let shown = options;
  let rest: typeof options = [];
  if (options.length > max) {
    const top = new Set([...options].sort((x, y) => (y.count ?? 0) - (x.count ?? 0)).slice(0, max).map((o) => o.value));
    if (value) top.add(value);
    shown = options.filter((o) => top.has(o.value));
    rest = options.filter((o) => !top.has(o.value));
  }
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1">
      <span className="mr-1 text-sm text-muted-foreground">{label}</span>
      {[{ value: "", label: "All" }, ...shown].map((o) => {
        const active = (value ?? "") === o.value;
        return (
          <Button key={o.value || "all"} variant="ghost" size="sm" asChild>
            <Link href={href(o.value || undefined)} data-chip aria-current={active ? "true" : undefined} scroll={false}>
              {o.label}
              {o.count !== undefined && <span className="font-normal text-muted-foreground tabular-nums">{num(o.count)}</span>}
            </Link>
          </Button>
        );
      })}
      {rest.length > 0 && <MoreChips label={`More ${label.toLowerCase()}s`} options={rest.map((o) => ({ ...o, href: href(o.value) }))} />}
      {value && (
        <Button variant="ghost" size="sm" className="text-muted-foreground" asChild>
          <Link href={href(undefined)} scroll={false}>Clear</Link>
        </Button>
      )}
    </div>
  );
}

export function Section({ title, children, aside, id }: { title: string; children: React.ReactNode; aside?: React.ReactNode; id?: string }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby={id}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={id} className="section-title">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm @xl:grid-cols-[max-content_1fr_max-content_1fr]">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="min-w-0 [overflow-wrap:anywhere]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Tag({ children }: { children: React.ReactNode }) {
  return (
    <Lbl kind="tag" className="max-w-40" title={typeof children === "string" ? children : undefined}>{children}</Lbl>
  );
}

export function TagList({ tags, max = 3 }: { tags: string[]; max?: number }) {
  const rest = tags.slice(max);
  return (
    <span className="flex items-center gap-1">
      {tags.slice(0, max).map((t) => (
        <Tag key={t}>{t}</Tag>
      ))}
      {rest.length > 0 && (
        <Lbl kind="tag" title={rest.join(", ")} className="shrink-0">
          +{rest.length}
          <span className="sr-only"> more: {rest.join(", ")}</span>
        </Lbl>
      )}
    </span>
  );
}

export const PAGE_SIZE = 100;
export function paginate<T>(rows: T[], page: string | undefined) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(pages, Math.max(1, Number.parseInt(page ?? "1", 10) || 1));
  return { current, pages, slice: rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE), total: rows.length };
}
export function Pager({ base, query, current, pages, total }: { base: string; query: Record<string, string | undefined>; current: number; pages: number; total: number }) {
  if (pages <= 1) return null;
  const href = (n: number) => {
    const q = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => v && k !== "page" && q.set(k, v));
    if (n > 1) q.set("page", String(n));
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  const from = (current - 1) * PAGE_SIZE + 1;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground tabular-nums">
        {num(from)}–{num(Math.min(total, current * PAGE_SIZE))} of {num(total)}
      </span>
      <span className="flex items-center gap-2">
        {current > 1 ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={href(current - 1)}>Previous</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Previous
          </Button>
        )}
        <span className="tabular-nums text-muted-foreground">
          Page {num(current)} of {num(pages)}
        </span>
        {current < pages ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={href(current + 1)}>Next</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Next
          </Button>
        )}
      </span>
    </nav>
  );
}

export function StatLink({ href, label, value, tone = "neutral", hint }: { href: string; label: string; value: React.ReactNode; tone?: "danger" | "warning" | "neutral"; hint?: string }) {
  return (
    <Item variant="outline" className="elev-card h-full" asChild>
      <Link href={href}>
        <ItemContent>
          <ItemDescription>{label}</ItemDescription>
          <ItemTitle className={cn("numeral", tone === "danger" && "text-destructive")}>{typeof value === "number" ? num(value) : value}</ItemTitle>
          {hint && <ItemDescription>{hint}</ItemDescription>}
        </ItemContent>
      </Link>
    </Item>
  );
}

export function ListPanel({
  title,
  summary,
  action,
  toolbar,
  footer,
  children,
}: {
  title: React.ReactNode;
  summary?: React.ReactNode;
  action?: React.ReactNode;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <PageHead title={title} meta={summary} actions={action} />
      <div className="px-(--page-gutter) pb-10">
        <section aria-labelledby="page-title" data-list-card data-kit-card className="elev-card flex min-w-0 flex-col overflow-clip">
          {toolbar && <div data-list-toolbar>{toolbar}</div>}
          {children}
          {footer}
        </section>
      </div>
    </>
  );
}

export function ListFrame({
  pathname,
  title,
  summary,
  action,
  children,
}: {
  pathname: string;
  query?: Record<string, string | string[] | undefined>;
  title?: React.ReactNode;
  summary?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return <ListPanel title={title ?? describeLocation(pathname).title} summary={summary} action={action}>{children}</ListPanel>;
}

export function ThPlain({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <TableHead data-align={/(^|\s)text-right(\s|$)/.test(className ?? "") ? "end" : undefined} className={cn("h-9 text-xs font-medium text-muted-foreground", className)}>{children}</TableHead>;
}

export function ViewToggle({ base, query, view }: { base: string; query: Record<string, string | string[] | undefined>; view: "table" | "grid" }) {
  const href = (to: "table" | "grid") => {
    const q = new URLSearchParams();
    Object.entries(query).forEach(([k, val]) => typeof val === "string" && val && k !== "view" && k !== "page" && q.set(k, val));
    if (to === "grid") q.set("view", "grid");
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  return (
    <div data-seg role="group" aria-label="View" className="t-tabs inline-flex">
      {(["table", "grid"] as const).map((to) => (
        <Link key={to} data-seg-item href={href(to)} aria-current={view === to ? "true" : undefined} aria-label={to === "table" ? "Table view" : "Grid view"} title={to === "table" ? "Table" : "Grid"} scroll={false}>
          {to === "table" ? <List /> : <LayoutGrid />}
        </Link>
      ))}
      <TabsPill />
    </div>
  );
}

export {
  BarList, Card, CardEmpty, CardFootLink, CardInset, CardLink, CardSection, CardTabs, CardTile, DetailList, Kpi, KpiRow, Meter, MetricList, RecordGrid, Ring, SegmentBar,
  type BarListItem, type KitFill, type Metric, type Segment,
} from "@shared/kit/kit";
