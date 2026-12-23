"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { Button, Checkbox, Spinner } from "@patternfly/react-core";
import { AngleRightIcon, ArrowsAltVIcon, ExclamationCircleIcon, LongArrowAltDownIcon, LongArrowAltUpIcon, RedoIcon } from "@shared/pf/pf-icons";

export type TreeNode<T> = {
  id: string;
  data: T;

  children?: TreeNode<T>[];

  hasChildren?: boolean;
};
export type TreeColumn<T> = {
  id: string;
  header: string;
  cell: (node: TreeNode<T>, depth: number) => React.ReactNode;

  sortValue?: (data: T) => string | number;
  align?: "start" | "end";

  width?: string;
};

type Sort = { id: string; dir: "asc" | "desc" } | null;
type Check3 = boolean | "mixed";
type Row<T> =
  | { kind: "node"; key: string; node: TreeNode<T>; depth: number; parent: TreeNode<T> | null; pos: number; size: number; expandable: boolean; open: boolean }
  | { kind: "loading"; key: string; depth: number; parent: TreeNode<T> }
  | { kind: "error"; key: string; depth: number; parent: TreeNode<T> };

export function TreeTable<T>({
  columns, nodes, label, getName, loadChildren, defaultExpanded = [], selectable = false, selected, onSelectedChange, onOpen, maxHeight, empty = "Nothing to show yet.", childNoun = "items",
}: {

  columns: TreeColumn<T>[];
  nodes: TreeNode<T>[];

  label: string;

  getName: (node: TreeNode<T>) => string;

  loadChildren?: (node: TreeNode<T>) => Promise<TreeNode<T>[]>;
  defaultExpanded?: string[];

  selectable?: boolean;
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;

  onOpen?: (node: TreeNode<T>) => void;

  maxHeight?: string;
  empty?: React.ReactNode;

  childNoun?: string;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(defaultExpanded));
  const [loaded, setLoaded] = useState<Record<string, TreeNode<T>[]>>({});
  const [status, setStatus] = useState<Record<string, { state: "loading" } | { state: "error"; message: string }>>({});
  const [sort, setSort] = useState<Sort>(null);
  const [own, setOwn] = useState<string[]>([]);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [input, setInput] = useState<"pointer" | "keyboard">("pointer");
  const [said, setSaid] = useState("");
  const body = useRef<HTMLTableSectionElement>(null);
  const uid = useId();

  const sel = useMemo(() => new Set(selected ?? own), [selected, own]);
  const selRef = useRef(sel);
  selRef.current = sel;
  const kids = useCallback((n: TreeNode<T>) => n.children ?? loaded[n.id], [loaded]);

  const rows = useMemo(() => {
    const col = sort && columns.find((c) => c.id === sort.id);
    const order = (list: TreeNode<T>[]) => {
      if (!sort || !col?.sortValue) return list;
      const by = col.sortValue;
      const sign = sort.dir === "asc" ? 1 : -1;
      return [...list].sort((a, b) => {
        const x = by(a.data), y = by(b.data);
        return sign * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true }));
      });
    };
    const out: Row<T>[] = [];
    const walk = (list: TreeNode<T>[], depth: number, parent: TreeNode<T> | null) => {
      const sorted = order(list);
      sorted.forEach((node, i) => {
        const c = kids(node);
        const expandable = c ? c.length > 0 : !!node.hasChildren;
        const open = expandable && expanded.has(node.id);
        out.push({ kind: "node", key: node.id, node, depth, parent, pos: i + 1, size: sorted.length, expandable, open });
        if (!open) return;
        const st = status[node.id];
        if (c) walk(c, depth + 1, node);
        else if (st?.state === "error") out.push({ kind: "error", key: `${node.id}::error`, depth: depth + 1, parent: node });
        else out.push({ kind: "loading", key: `${node.id}::loading`, depth: depth + 1, parent: node });
      });
    };
    walk(nodes, 0, null);
    return out;
  }, [nodes, kids, expanded, status, sort, columns]);

  const stateOf = (n: TreeNode<T>): Check3 => {
    const c = kids(n);
    if (!c?.length) return sel.has(n.id);
    const states = c.map(stateOf);
    return states.every((x) => x === true) ? true : states.every((x) => x === false) ? false : "mixed";
  };
  const commit = (next: Set<string>, extra?: { under: string; list: TreeNode<T>[] }) => {
    const below = (n: TreeNode<T>) => (extra && n.id === extra.under ? extra.list : kids(n));

    const settle = (n: TreeNode<T>): boolean => {
      const c = below(n);
      if (!c?.length) return next.has(n.id);
      const all = c.map(settle).every(Boolean);
      if (all) next.add(n.id); else next.delete(n.id);
      return all;
    };
    nodes.forEach(settle);
    const ids = [...next];
    if (selected === undefined) setOwn(ids);
    onSelectedChange?.(ids);
  };
  const toggleSelect = (n: TreeNode<T>) => {
    const on = stateOf(n) !== true;
    const next = new Set(sel);
    const mark = (x: TreeNode<T>) => { if (on) next.add(x.id); else next.delete(x.id); kids(x)?.forEach(mark); };
    mark(n);
    commit(next);
    setSaid(`${getName(n)} ${on ? "selected" : "not selected"}. ${next.size === 0 ? "Nothing selected" : `${next.size} selected`}`);
  };

  const load = async (n: TreeNode<T>) => {
    if (!loadChildren) return;
    setStatus((m) => ({ ...m, [n.id]: { state: "loading" } }));
    setSaid(`Loading ${childNoun} in ${getName(n)}`);
    try {
      const list = await loadChildren(n);
      setLoaded((m) => ({ ...m, [n.id]: list }));
      setStatus(({ [n.id]: _, ...rest }) => rest);
      setSaid(list.length === 0 ? `${getName(n)} has no ${childNoun}` : `Loaded ${list.length} ${childNoun} in ${getName(n)}`);

      if (selectable && selRef.current.has(n.id) && list.length) {
        const next = new Set(selRef.current);
        list.forEach((c) => next.add(c.id));
        commit(next, { under: n.id, list });
      }
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : "The request did not finish.";
      setStatus((m) => ({ ...m, [n.id]: { state: "error", message } }));
      setSaid(`Error. Could not load ${childNoun} in ${getName(n)}. ${message}`);
    }
  };
  const expand = (n: TreeNode<T>) => {
    setExpanded((e) => new Set(e).add(n.id));
    if (!kids(n) && n.hasChildren && status[n.id]?.state !== "loading") void load(n);
  };
  const collapse = (n: TreeNode<T>) => setExpanded((e) => { const next = new Set(e); next.delete(n.id); return next; });

  const stops = rows.filter((r) => r.kind !== "loading");
  const tabKey = stops.some((r) => r.key === focusKey) ? focusKey : stops[0]?.key ?? null;
  const domId = (key: string) => `${uid}-${key}`;
  const focusRow = (key: string | undefined) => {
    if (!key) return;
    setFocusKey(key);
    document.getElementById(domId(key))?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTableSectionElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-key]");
    if (!el || e.altKey || e.ctrlKey || e.metaKey) return;
    const at = stops.findIndex((r) => r.key === el.dataset.key);
    const row = stops[at];
    if (!row) return;
    const done = () => { e.preventDefault(); if (input !== "keyboard") setInput("keyboard"); };
    switch (e.key) {
      case "ArrowDown": done(); focusRow(stops[Math.min(at + 1, stops.length - 1)].key); break;
      case "ArrowUp": done(); focusRow(stops[Math.max(at - 1, 0)].key); break;
      case "Home": done(); focusRow(stops[0].key); break;
      case "End": done(); focusRow(stops[stops.length - 1].key); break;
      case "ArrowRight":
        done();
        if (row.kind !== "node" || !row.expandable) break;
        if (!row.open) expand(row.node);
        else if (stops[at + 1] && stops[at + 1].parent?.id === row.node.id) focusRow(stops[at + 1].key);
        break;
      case "ArrowLeft":
        done();
        if (row.kind === "node" && row.open) collapse(row.node);
        else if (row.parent) focusRow(row.parent.id);
        break;
      case "*":
        done();
        stops.forEach((r) => { if (r.kind === "node" && r.expandable && !r.open && r.parent?.id === row.parent?.id) expand(r.node); });
        break;
      case " ":
        if (row.kind === "node" && selectable) { done(); toggleSelect(row.node); }
        break;
      case "Enter":
        done();
        if (row.kind === "error") { focusRow(row.parent.id); void load(row.parent); }
        else if (row.kind === "node") onOpen?.(row.node);
        break;
    }
  };

  const cycleSort = (c: TreeColumn<T>) => {
    const next: Sort = sort?.id !== c.id ? { id: c.id, dir: "asc" } : sort.dir === "asc" ? { id: c.id, dir: "desc" } : null;
    setSort(next);
    setSaid(next ? `Sorted by ${c.header}, ${next.dir === "asc" ? "ascending" : "descending"}, within each level` : "Sorting cleared");
  };

  const span = columns.length;
  const guides = (depth: number) => Array.from({ length: depth }, (_, i) => <span key={i} className="hcc-tree-guide" aria-hidden />);

  return (
    <div className="hcc-tree" style={maxHeight ? { maxHeight } : undefined} data-input={input} onPointerDown={() => { if (input !== "pointer") setInput("pointer"); }}>
      <table role="treegrid" aria-label={label} aria-multiselectable={selectable || undefined} className="pf-v6-c-table pf-m-compact pf-m-tree-view hcc-tree-table">
        <colgroup>
          {columns.map((c, i) => <col key={c.id} style={i > 0 && c.width ? { width: c.width } : undefined} />)}
        </colgroup>
        <thead className="pf-v6-c-table__thead">
          <tr role="row" className="pf-v6-c-table__tr">
            {columns.map((c) => {
              const dir = sort?.id === c.id ? sort.dir : null;
              return (
                <th key={c.id} role="columnheader" scope="col" className={`pf-v6-c-table__th hcc-tree-th${c.sortValue ? " pf-v6-c-table__sort" : ""}${dir ? " pf-m-selected" : ""}`} data-align={c.align} aria-sort={c.sortValue ? (dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none") : undefined}>
                  {c.sortValue ? (
                    <button type="button" className="pf-v6-c-table__button" onClick={() => cycleSort(c)}>
                      <span className="pf-v6-c-table__button-content">
                        <span className="pf-v6-c-table__text">{c.header}</span>
                        <span className="pf-v6-c-table__sort-indicator">{dir === "asc" ? <LongArrowAltUpIcon /> : dir === "desc" ? <LongArrowAltDownIcon /> : <ArrowsAltVIcon />}</span>
                      </span>
                    </button>
                  ) : c.header}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody ref={body} className="pf-v6-c-table__tbody" onKeyDown={onKeyDown}>
          {rows.length === 0 && (
            <tr role="row">
              <td role="gridcell" colSpan={span} className="pf-v6-c-table__td hcc-tree-empty">{empty}</td>
            </tr>
          )}
          {rows.map((r) => {
            if (r.kind === "loading") {
              return (
                <tr key={r.key} role="row" aria-level={r.depth + 1} aria-busy className="pf-v6-c-table__tr hcc-tree-row">
                  <td role="gridcell" colSpan={span} className="pf-v6-c-table__td hcc-tree-cell">
                    <div className="hcc-tree-line">
                      {guides(r.depth)}
                      <span className="hcc-tree-slot"><Spinner size="sm" aria-hidden /></span>
                      <span className="hcc-tree-note">Loading {childNoun}</span>
                    </div>
                  </td>
                </tr>
              );
            }
            if (r.kind === "error") {
              const st = status[r.parent.id];
              return (
                <tr key={r.key} id={domId(r.key)} data-key={r.key} role="row" aria-level={r.depth + 1} tabIndex={tabKey === r.key ? 0 : -1} className="pf-v6-c-table__tr hcc-tree-row" onFocus={() => setFocusKey(r.key)}>
                  <td role="gridcell" colSpan={span} className="pf-v6-c-table__td hcc-tree-cell">
                    <div className="hcc-tree-line">
                      {guides(r.depth)}
                      <span className="hcc-tree-slot"><ExclamationCircleIcon aria-hidden className="hcc-tree-danger-icon" /></span>
                      <span className="hcc-tree-error">
                        <span className="hcc-tree-danger-word">Error</span>
                        <span className="hcc-tree-error-text">Could not load {childNoun}. {st?.state === "error" ? st.message : ""}</span>
                      </span>
                      <Button variant="secondary" size="sm" tabIndex={-1} className="hcc-tree-retry" icon={<RedoIcon />} onClick={() => { focusRow(r.parent.id); void load(r.parent); }}>Retry</Button>
                    </div>
                  </td>
                </tr>
              );
            }
            const { node } = r;
            const name = getName(node);
            const checked: Check3 = selectable ? stateOf(node) : false;
            return (
              <tr
                key={r.key} id={domId(r.key)} data-key={r.key} role="row" className="pf-v6-c-table__tr hcc-tree-row"
                aria-level={r.depth + 1} aria-posinset={r.pos} aria-setsize={r.size}
                aria-expanded={r.expandable ? r.open : undefined}
                aria-selected={selectable ? checked === true : undefined}
                data-selected={checked === true || undefined}
                tabIndex={tabKey === r.key ? 0 : -1}
                onFocus={() => setFocusKey(r.key)}
                onDoubleClick={onOpen ? () => onOpen(node) : undefined}
              >
                {columns.map((c, i) => i === 0 ? (
                  <td key={c.id} role="gridcell" className="pf-v6-c-table__td hcc-tree-cell">
                    <div className="hcc-tree-line">
                      {guides(r.depth)}
                      <span className="hcc-tree-slot">
                        {r.expandable && (
                          <Button variant="plain" size="sm" tabIndex={-1} className="hcc-tree-toggle" data-open={r.open || undefined} aria-label={`${r.open ? "Collapse" : "Expand"} ${name}`} onClick={() => (r.open ? collapse(node) : expand(node))}
                            icon={<AngleRightIcon />} />
                        )}
                      </span>
                      {selectable && (
                        <Checkbox id={`${uid}-sel-${node.id}`} className="hcc-tree-check" tabIndex={-1} aria-label={`Select ${name}`}
                          isChecked={checked === "mixed" ? null : checked} onChange={() => toggleSelect(node)} />
                      )}
                      <div className="hcc-tree-content">{c.cell(node, r.depth)}</div>
                    </div>
                  </td>
                ) : (
                  <td key={c.id} role="gridcell" className="pf-v6-c-table__td hcc-tree-td" data-align={c.align}>{c.cell(node, r.depth)}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <span role="status" className="pf-v6-screen-reader">{said}</span>
    </div>
  );
}
