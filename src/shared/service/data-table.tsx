"use client";

import { SearchInput } from "@patternfly/react-core";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, DownloadIcon, Filter, Settings, X } from "@shared/icons";
import { Pagination } from "@patternfly/react-core";
import { ArrowsAltVIcon, LongArrowAltDownIcon, LongArrowAltUpIcon } from "@patternfly/react-icons";
import { SelectionBar } from "@shared/kit/SelectionBar";
import { Button } from "@shared/ui/button";
import { Checkbox } from "@shared/ui/checkbox";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@shared/ui/command";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger } from "@shared/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/ui/popover";
import { TableBody, TableCell, TableHead, TableHeader, TableRow, Table as UITable } from "@shared/ui/table";
import { cn } from "@shared/utils";
import { EmptyState } from "./table";

const NF = new Intl.NumberFormat("en-US");
const num = (n: number) => NF.format(n);

export interface Column<R> {
  key: string;
  label: string;

  align?: "end";

  sort?: (row: R) => string | number;
  cell: (row: R) => ReactNode;

  hideable?: boolean;
  className?: string;
}

export interface Facet<R> {

  param: string;
  label: string;

  as: "chips" | "menu" | "chip";

  options?: { value: string; label: string }[];

  parse?: (raw: string) => string | undefined;

  chipLabel?: (value: string) => string;
  match: (row: R, value: string) => boolean;
}

export interface DataTableProps<R> {

  label: string;

  noun: [string, string];
  rows: R[];
  rowKey: (row: R) => string;
  columns: Column<R>[];
  search?: { text: (row: R) => string; placeholder: string };
  facets?: Facet<R>[];
  defaultSort?: { key: string; dir: 1 | -1 };
  pageSize?: number;
  selectable?: { name: (row: R) => string; actions?: (rows: R[], clear: () => void) => ReactNode };
  exportCsv?: { filename: string; header: string[]; row: (row: R) => (string | number)[]; onDone?: (count: number) => void };
  columnsMenu?: boolean;
  rowActions?: (row: R) => ReactNode;
  highlight?: (row: R) => boolean;

  group?: { by: (row: R) => string; head: (key: string, rows: R[]) => ReactNode };

  plain?: boolean;

  emptyText?: string;
}

function useTableState(sync: boolean) {
  const params = useSearchParams();
  const pathname = usePathname();
  const [local, setLocal] = useState<Record<string, string | undefined>>({});
  const get = (k: string) => (sync ? params.get(k) ?? undefined : local[k]);
  const set = (patch: Record<string, string | undefined>, push = false) => {
    if (!sync) return setLocal((s) => ({ ...s, ...patch }));
    const p = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) if (v) p.set(k, v); else p.delete(k);
    const qs = p.toString();
    const url = qs ? `${pathname}?${qs}` : pathname;

    if (push) window.history.pushState(null, "", url); else window.history.replaceState(null, "", url);
  };
  return { get, set };
}

const cmp = (x: string | number, y: string | number) => (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true }));

export function DataTable<R>({
  label, noun, rows, rowKey, columns, search, facets = [], defaultSort, pageSize = 50, selectable, exportCsv, columnsMenu, rowActions, highlight, group, plain, emptyText,
}: DataTableProps<R>) {
  const { get, set } = useTableState(!plain);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [closed, setClosed] = useState<Set<string>>(new Set());

  const urlQ = get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  useEffect(() => setQ(urlQ), [urlQ]);
  const typeQ = (v: string) => { setQ(v); set({ q: v.trim() ? v : undefined, page: undefined }); };

  const values = facets.map((f) => {
    const raw = get(f.param);
    if (!raw) return undefined;
    if (f.as === "chip") return f.parse ? f.parse(raw) : raw;
    return f.options?.some((o) => o.value === raw) ? raw : undefined;
  });

  const sortRaw = get("sort");
  const sortable = (key: string) => columns.find((c) => c.key === key && c.sort);
  const sort = sortRaw && sortable(sortRaw.replace(/^-/, "")) ? { key: sortRaw.replace(/^-/, ""), dir: (sortRaw.startsWith("-") ? -1 : 1) as 1 | -1 } : defaultSort;
  const setSort = (key: string) => {
    const dir = sort?.key === key ? (sort.dir === 1 ? -1 : 1) : 1;
    const isDefault = defaultSort && defaultSort.key === key && defaultSort.dir === dir;
    set({ sort: isDefault ? undefined : `${dir === -1 ? "-" : ""}${key}`, page: undefined });
  };

  const needle = q.trim().toLowerCase();
  const valueKey = values.join("\u0000");
  const { filtered, counts } = useMemo(() => {
    const textOk = (r: R) => !needle || !search || search.text(r).toLowerCase().includes(needle);
    const facetOk = (r: R, skip = -1) => facets.every((f, i) => i === skip || !values[i] || f.match(r, values[i]!));
    const list = rows.filter((r) => textOk(r) && facetOk(r));
    const col = sort && columns.find((c) => c.key === sort.key);
    if (col?.sort) list.sort((a, b) => cmp(col.sort!(a), col.sort!(b)) * sort!.dir);

    const counts = facets.map((f, i) => {
      if (f.as === "chip" || !f.options) return {} as Record<string, number>;
      const pool = rows.filter((r) => textOk(r) && facetOk(r, i));
      return Object.fromEntries(f.options.map((o) => [o.value, pool.filter((r) => f.match(r, o.value)).length]));
    });
    return { filtered: list, counts };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, needle, valueKey, sort?.key, sort?.dir, columns]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(pages, Math.max(1, Number.parseInt(get("page") ?? "1", 10) || 1));
  const shown = filtered.slice((current - 1) * pageSize, current * pageSize);
  const cols = columns.filter((c) => !hidden.has(c.key));
  const span = cols.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0);
  const anyFilter = !!needle || values.some(Boolean);
  const showAll = () => { setQ(""); set({ q: undefined, page: undefined, ...Object.fromEntries(facets.map((f) => [f.param, undefined])) }, true); };

  const allOnPage = shown.length > 0 && shown.every((r) => selected.has(rowKey(r)));
  const someOnPage = shown.some((r) => selected.has(rowKey(r)));
  const picked = selected.size ? rows.filter((r) => selected.has(rowKey(r))) : [];
  const clearPicked = () => setSelected(new Set());

  const doExport = () => {
    if (!exportCsv) return;
    const list = picked.length ? picked : filtered;
    const csv = [exportCsv.header.join(","), ...list.map((r) => exportCsv.row(r).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = exportCsv.filename;
    a.click();
    URL.revokeObjectURL(a.href);
    exportCsv.onDone?.(list.length);
  };

  const groups = group
    ? [...new Set(shown.map(group.by))].map((key) => ({ key, rows: shown.filter((r) => group.by(r) === key) })).sort((a, b) => b.rows.length - a.rows.length)
    : [{ key: "", rows: shown }];

  const renderRow = (r: R) => {
    const id = rowKey(r);
    const on = selected.has(id);
    return (
      <TableRow key={id} data-state={on || highlight?.(r) ? "selected" : undefined} data-highlight={highlight?.(r) || undefined}>
        {selectable && (
          <TableCell>
            <Checkbox aria-label={`Select ${selectable.name(r)}`} checked={on} onCheckedChange={(v) => setSelected((prev) => { const n = new Set(prev); if (v === true) n.add(id); else n.delete(id); return n; })} />
          </TableCell>
        )}
        {cols.map((c) => (
          <TableCell key={c.key} data-align={c.align} className={c.className}>{c.cell(r)}</TableCell>
        ))}
        {rowActions && <TableCell data-more>{rowActions(r)}</TableCell>}
      </TableRow>
    );
  };

  return (
    <div className="flex min-w-0 flex-col">
      {!plain && (
        <div data-list-toolbar className="flex flex-wrap items-center gap-x-2 gap-y-1" role="toolbar" aria-label={`${label} filters`}>
            <>
              {search && (
                <div className="w-64 max-w-full"><SearchInput value={q} onChange={(_e, v) => typeQ(v)} onClear={() => typeQ("")} placeholder={search.placeholder} aria-label={`Filter ${noun[1]}`} /></div>
              )}
              {facets.map((f, i) =>
                f.as === "menu" ? (
                  <FacetMenu key={f.param} facet={f} value={values[i]} counts={counts[i]} onPick={(v) => set({ [f.param]: v, page: undefined }, true)} />
                ) : f.as === "chips" ? (
                  <div key={f.param} role="group" aria-label={f.label} className="flex flex-wrap items-center gap-1">
                    <span className="mr-1 text-sm text-muted-foreground">{f.label}</span>
                    {[{ value: "", label: "All" }, ...(f.options ?? [])].map((o) => {
                      const active = (values[i] ?? "") === o.value;
                      return (
                        <Button key={o.value || "all"} variant="ghost" size="sm" data-chip aria-pressed={active} onClick={() => set({ [f.param]: o.value || undefined, page: undefined }, true)}>
                          {o.label}
                          {o.value && <span className="font-normal text-muted-foreground tabular-nums">{num(counts[i][o.value] ?? 0)}</span>}
                        </Button>
                      );
                    })}
                  </div>
                ) : values[i] ? (
                  <Button key={f.param} variant="outline" size="sm" data-chip aria-pressed="true" aria-label={`Remove filter: ${f.chipLabel?.(values[i]!) ?? values[i]}`} onClick={() => set({ [f.param]: undefined, page: undefined }, true)}>
                    {f.chipLabel?.(values[i]!) ?? values[i]}
                    <X data-icon="inline-end" />
                  </Button>
                ) : null,
              )}
              {anyFilter && <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={showAll}>Clear filters</Button>}
            </>
          <span className="ml-auto text-meta tabular-nums text-muted-foreground max-md:hidden" aria-live="polite">
            {filtered.length === rows.length ? `${num(rows.length)} ${rows.length === 1 ? noun[0] : noun[1]}` : `${num(filtered.length)} of ${num(rows.length)}`}
          </span>
            <>
              {exportCsv && <Button variant="ghost" size="icon" className="text-muted-foreground" aria-label="Export as CSV" title="Export CSV" onClick={doExport}><DownloadIcon /></Button>}
              {columnsMenu && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="text-muted-foreground" aria-label="Choose columns" title="Columns"><Settings /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-48">
                    <DropdownMenuLabel>Columns</DropdownMenuLabel>
                    {columns.filter((c) => c.hideable).map((c) => (
                      <DropdownMenuCheckboxItem
                        key={c.key}
                        checked={!hidden.has(c.key)}
                        onSelect={(e) => e.preventDefault()}
                        onCheckedChange={(on) => setHidden((prev) => { const n = new Set(prev); if (on) n.delete(c.key); else n.add(c.key); return n; })}
                      >
                        {c.label}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </>
        </div>
      )}

      <div data-table-box className="min-w-0 overflow-x-auto">
        <UITable aria-label={label}>
          <TableHeader>
            <TableRow>
              {selectable && (
                <TableHead>
                  <Checkbox
                    aria-label="Select all on this page"
                    checked={allOnPage ? true : someOnPage ? "indeterminate" : false}
                    onCheckedChange={(on) => setSelected((prev) => { const n = new Set(prev); shown.forEach((r) => (on ? n.add(rowKey(r)) : n.delete(rowKey(r)))); return n; })}
                  />
                </TableHead>
              )}
              {cols.map((c) => {
                const active = !!c.sort && sort?.key === c.key;
                return (
                  <TableHead key={c.key} scope="col" data-align={c.align} className={cn(c.sort && "pf-v6-c-table__sort", active && "pf-m-selected")} aria-sort={active ? (sort!.dir === 1 ? "ascending" : "descending") : c.sort ? "none" : undefined}>
                    {c.sort ? (

                      <button type="button" title={`Sort by ${c.label.toLowerCase()}`} className="pf-v6-c-table__button" onClick={() => setSort(c.key)}>
                        <span className="pf-v6-c-table__button-content">
                          <span className="pf-v6-c-table__text">{c.label}</span>
                          <span className="pf-v6-c-table__sort-indicator">{active ? (sort!.dir === 1 ? <LongArrowAltUpIcon /> : <LongArrowAltDownIcon />) : <ArrowsAltVIcon />}</span>
                        </span>
                      </button>
                    ) : (
                      c.label
                    )}
                  </TableHead>
                );
              })}
              {rowActions && <TableHead data-more><span className="sr-only">Actions</span></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.length === 0 && (
              <TableRow>
                <TableCell data-empty-cell={plain ? undefined : ""} colSpan={span}>
                  {plain ? (
                    <p className="text-sm text-muted-foreground">{emptyText ?? `No ${noun[1]}.`}</p>
                  ) : (
                    <EmptyState
                      title={`No ${noun[1]} match`}
                      body={`Nothing here matches the current filters. ${num(rows.length)} ${rows.length === 1 ? noun[0] : noun[1]} in all.`}
                      action={<Button variant="outline" onClick={showAll}>Show all</Button>}
                    />
                  )}
                </TableCell>
              </TableRow>
            )}
            {groups.map((g) => {
              if (!group) return <Fragment key="all">{g.rows.map(renderRow)}</Fragment>;
              const open = !closed.has(g.key);
              return (
                <Fragment key={g.key}>
                  <tr data-group-row className="pf-v6-c-table__tr pfc-table-group">
                    <td colSpan={span} className="pf-v6-c-table__td">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setClosed((c) => { const n = new Set(c); if (open) n.add(g.key); else n.delete(g.key); return n; })}
                        className="flex items-center gap-2 text-xs font-medium outline-none focus-visible:underline"
                      >
                        {open ? <ChevronDown className="size-3.5 text-muted-foreground" /> : <ChevronRight className="size-3.5 text-muted-foreground" />}
                        {group.head(g.key, g.rows)}
                      </button>
                    </td>
                  </tr>
                  {open && g.rows.map(renderRow)}
                </Fragment>
              );
            })}
          </TableBody>
        </UITable>
      </div>

      {selectable && (
        <SelectionBar count={selected.size} noun={noun[0]} plural={noun[1]} onClear={clearPicked}
          actions={exportCsv ? [{ label: "Export CSV", icon: DownloadIcon, onClick: doExport }] : []}>
          {selected.size > 0 && selectable.actions?.(picked, clearPicked)}
        </SelectionBar>
      )}

      {pages > 1 && (
        <Pagination
          variant="bottom"
          isCompact
          itemCount={filtered.length}
          perPage={pageSize}
          page={current}
          perPageOptions={[{ title: String(pageSize), value: pageSize }]}
          onSetPage={(_e, p) => set({ page: p > 1 ? String(p) : undefined })}
          titles={{ paginationAriaLabel: "Pagination" }}
        />
      )}
    </div>
  );
}

function FacetMenu<R>({ facet, value, counts, onPick }: { facet: Facet<R>; value?: string; counts: Record<string, number>; onPick: (v?: string) => void }) {
  const [open, setOpen] = useState(false);
  const options = facet.options ?? [];
  const pick = (v?: string) => { setOpen(false); onPick(v); };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className={cn("text-meta", value && "border-foreground")}>
          <Filter /> {facet.label}
          {value && <span className="font-normal text-muted-foreground">is</span>}
          {value && <span>{options.find((o) => o.value === value)?.label ?? value}</span>}
          <ChevronDown data-icon="inline-end" className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 p-0">
        <Command>
          <CommandInput placeholder={`Search ${num(options.length)} ${facet.label.toLowerCase()}s`} />
          <CommandList>
            <CommandEmpty>No {facet.label.toLowerCase()} matches</CommandEmpty>
            <CommandItem value={`any ${facet.label}`} onSelect={() => pick(undefined)} data-checked={!value || undefined}>
              <span className="flex-1">Any {facet.label.toLowerCase()}</span>
            </CommandItem>
            {options.map((o) => (
              <CommandItem key={o.value} value={o.label} onSelect={() => pick(o.value)} data-checked={value === o.value || undefined} className={cn(value === o.value && "font-medium")}>
                <span className="flex-1 truncate">{o.label}</span>
                <span className="text-xs tabular-nums text-muted-foreground">{num(counts[o.value] ?? 0)}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function RecordTable<R>(props: Omit<DataTableProps<R>, "plain" | "search" | "facets" | "selectable" | "exportCsv" | "columnsMenu" | "pageSize">) {
  return <DataTable {...props} plain pageSize={Number.MAX_SAFE_INTEGER} />;
}

export function useLiveQuery(): Record<string, string | undefined> {
  const params = useSearchParams();
  return useMemo(() => Object.fromEntries(params.entries()), [params]);
}
