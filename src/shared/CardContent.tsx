"use client";

import "./card-content.css";
import { useMemo, useState } from "react";
import {
  Badge, Button, Checkbox, DataList, DataListAction, DataListCell, DataListItem, DataListItemCells, DataListItemRow,
  DescriptionList, DescriptionListDescription, DescriptionListGroup, DescriptionListTerm, Dropdown, DropdownItem, DropdownList,
  EmptyState, EmptyStateBody, EmptyStateFooter, MenuToggle, SearchInput, Select, SelectList, SelectOption, Skeleton,
  ToggleGroup, ToggleGroupItem, Toolbar, ToolbarContent, ToolbarItem,
} from "@patternfly/react-core";
import { Table } from "@patternfly/react-table/dist/esm/components/Table/Table";
import { ChevronDown, DownloadIcon } from "./icons";
import { Lbl } from "./pf/Lbl";

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");
const Thead = ({ className, children }: { className?: string; children: React.ReactNode }) => <thead className={cx("pf-v6-c-table__thead", className)}>{children}</thead>;
const Tbody = ({ children }: { children: React.ReactNode }) => <tbody className="pf-v6-c-table__tbody">{children}</tbody>;
const Tr = ({ isClickable, isRowSelected, children, ...rest }: { isClickable?: boolean; isRowSelected?: boolean; children: React.ReactNode } & React.HTMLAttributes<HTMLTableRowElement> & { "data-force"?: string }) =>
  <tr {...rest} className={cx("pf-v6-c-table__tr", isClickable && "pf-m-clickable", isRowSelected && "pf-m-selected")}>{children}</tr>;
const Th = ({ className, children, sort, screenReaderText, ...rest }: { className?: string; children?: React.ReactNode; sort?: { dir: "asc" | "desc"; onSort: () => void }; screenReaderText?: string } & React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th {...rest} scope="col" className={cx("pf-v6-c-table__th", sort && "pf-v6-c-table__sort pf-m-selected", className)} aria-sort={sort ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}>
    {sort ? (
      <button type="button" className="pf-v6-c-table__button" onClick={sort.onSort}>
        <span className="pf-v6-c-table__button-content"><span className="pf-v6-c-table__text">{children}</span><span className="pf-v6-c-table__sort-indicator">{sort.dir === "asc" ? <ArrowUpIcon /> : <ArrowDownIcon />}</span></span>
      </button>
    ) : children}
    {screenReaderText && <span className="pf-v6-screen-reader">{screenReaderText}</span>}
  </th>
);
const Td = ({ className, children, dataLabel, ...rest }: { className?: string; children?: React.ReactNode; dataLabel?: string } & React.TdHTMLAttributes<HTMLTableCellElement>) =>
  <td {...rest} data-label={dataLabel} className={cx("pf-v6-c-table__td", className)}>{children}</td>;

import { Card } from "./kit/kit";
import { SelectionBar } from "./kit/SelectionBar";
import { EmptyIcon } from "./EmptyIcon";
import { STRESS, useDemoData, type DataSetId } from "./demo-data";
import { LongArrowAltDownIcon as ArrowDownIcon, LongArrowAltUpIcon as ArrowUpIcon, EllipsisHIcon } from "@shared/pf/pf-icons";

type Row = { id: string; name: string; ip: string; os: string; role: string; status: "Reporting" | "Not checking in"; seen: string; sev: "important" | "moderate" | null; recs: number };
const ROWS: Row[] = [
  { id: "1", name: "rhel-prod-01", ip: "10.20.1.11", os: "RHEL 9.4", role: "Web frontend", status: "Reporting", seen: "6 min ago", sev: "important", recs: 3 },
  { id: "2", name: "rhel-prod-02", ip: "10.20.1.12", os: "RHEL 9.4", role: "Web frontend", status: "Reporting", seen: "6 min ago", sev: "important", recs: 1 },
  { id: "3", name: "rhel-prod-03", ip: "10.20.1.21", os: "RHEL 9.4", role: "API gateway", status: "Reporting", seen: "9 min ago", sev: null, recs: 0 },
  { id: "4", name: "rhel-prod-04", ip: "10.20.2.31", os: "RHEL 9.2", role: "Message broker", status: "Not checking in", seen: "8 days ago", sev: "moderate", recs: 2 },
  { id: "5", name: "rhel-prod-08", ip: "10.20.3.40", os: "RHEL 8.10", role: "Batch scheduler", status: "Reporting", seen: "22 min ago", sev: "moderate", recs: 1 },
];

const STRESS_ROWS: Row[] = [
  { id: "s1", name: STRESS.fqdn, ip: STRESS.ipv6, os: STRESS.os, role: STRESS.role, status: "Not checking in", seen: STRESS.seen, sev: "important", recs: 1284 },
  { id: "s2", name: "rhel-ç-ü-ø-ß-prod-α-01", ip: "10.241.118.207", os: STRESS.os, role: "Web", status: "Reporting", seen: "just now", sev: "moderate", recs: 99999 },
  ...ROWS,
];
const ROWS_BY_SET: Record<DataSetId, Row[]> = { demo: ROWS, stress: STRESS_ROWS, empty: [], one: ROWS.slice(0, 1) };
const TOTAL_BY_SET: Record<DataSetId, number> = { demo: 164, stress: STRESS.count, empty: 0, one: 1 };
const SEV = { important: "Important", moderate: "Moderate" } as const;
const STATES = [["data", "Data"], ["loading", "Loading"], ["nomatch", "No match"], ["empty", "Empty"]] as const;

function PartToggle({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return <Button variant="tertiary" className="pfk-btn pfk-md pfk-chip-toggle" aria-pressed={on} onClick={() => set(!on)}>{label}</Button>;
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <ToggleGroup aria-label={label} className="pfk-seg pfk-seg-md">
      {options.map(([id, text]) => <ToggleGroupItem key={id} text={text} isSelected={value === id} onChange={() => onChange(id)} />)}
    </ToggleGroup>
  );
}

function FilterMenu({ label, options }: { label: string; options: string[] }) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <Select
      isOpen={open}
      onOpenChange={setOpen}
      selected={chosen}
      onSelect={(_e, v) => setChosen((c) => (c.includes(String(v)) ? c.filter((x) => x !== String(v)) : [...c, String(v)]))}
      toggle={(ref) => (
        <MenuToggle ref={ref} className="pfk-filter-toggle" isExpanded={open} onClick={() => setOpen(!open)} badge={chosen.length ? <Badge isRead>{chosen.length}</Badge> : undefined}>{label}<ChevronDown aria-hidden className="pfk-filter-chevron" /></MenuToggle>
      )}
      className="hcc-menu"
    >
      <SelectList>{options.map((o) => <SelectOption key={o} value={o} hasCheckbox isSelected={chosen.includes(o)}>{o}</SelectOption>)}</SelectList>
    </Select>
  );
}

function RowMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dropdown
      isOpen={open}
      onOpenChange={setOpen}
      onSelect={() => setOpen(false)}
      popperProps={{ position: "end" }}
      toggle={(ref) => <MenuToggle ref={ref} variant="plain" aria-label={`Actions for ${name}`} isExpanded={open} onClick={() => setOpen(!open)} className="pfk-icon-toggle"><EllipsisHIcon /></MenuToggle>}
      className="hcc-menu"
    >
      <DropdownList>
        <DropdownItem>Open</DropdownItem>
        <DropdownItem>Plan fix</DropdownItem>
        <DropdownItem>Add tag</DropdownItem>
      </DropdownList>
    </Dropdown>
  );
}

const Two = ({ main, sub, two }: { main: React.ReactNode; sub: string; two: boolean }) => <><span className="cc-main">{main}</span>{two && <span className="cc-sub">{sub}</span>}</>;

function Cells({ r, two }: { r: Row; two: boolean }) {
  return (
    <>
      <Td dataLabel="Name"><Two two={two} main={<Button variant="link" isInline className="pfk-row-link" component="a" href="#card-content" onClick={(e) => e.preventDefault()}>{r.name}</Button>} sub={r.ip} /></Td>
      <Td dataLabel="Status"><Two two={two} main={<><i className="cc-dot" data-bad={r.status !== "Reporting" || undefined} />{r.status}</>} sub={`Last seen ${r.seen}`} /></Td>
      <Td dataLabel="Operating system"><Two two={two} main={r.os} sub={r.role} /></Td>
      <Td dataLabel="Highest severity">{r.sev ? <Lbl tone={r.sev}>{SEV[r.sev]}</Lbl> : <span className="cc-none">None</span>}</Td>
      <Td dataLabel="Findings" className="cc-num">{r.recs}</Td>
    </>
  );
}

const HEADS = ["Name", "Status", "Operating system", "Highest severity"] as const;

function Grid() {
  const [toolbar, setToolbar] = useState(true);
  const [heads, setHeads] = useState(true);
  const [checks, setChecks] = useState(true);
  const [two, setTwo] = useState(true);
  const [state, setState] = useState<(typeof STATES)[number][0]>("data");
  const [q, setQ] = useState("");
  const [dir, setDir] = useState<"asc" | "desc">("asc");
  const [sel, setSel] = useState<string[]>([]);
  const set = useDemoData();
  const source = ROWS_BY_SET[set];
  const total = TOTAL_BY_SET[set];
  const rows = useMemo(() => source.filter((r) => `${r.name} ${r.os} ${r.role}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name) * (dir === "asc" ? 1 : -1)), [q, dir, source]);
  const shown = state === "nomatch" || state === "empty" ? [] : rows;
  const cols = 5 + (checks ? 1 : 0) + 1;
  const picked = checks && state === "data" ? sel.filter((id) => shown.some((r) => r.id === id)) : [];
  const toggle = (id: string, on: boolean) => setSel((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
  const clear = () => { setQ(""); setState("data"); };
  const none = state === "empty" || total === 0;
  const all = picked.length > 0 && picked.length === shown.length;
  return (
    <div className="cc-stack">
      <div className="cc-options">
        <span className="cc-chips" role="group" aria-label="Parts">
          <PartToggle label="Toolbar" on={toolbar} set={setToolbar} />
          <PartToggle label="Column headers" on={heads} set={setHeads} />
          <PartToggle label="Checkboxes" on={checks} set={setChecks} />
          <PartToggle label="Two lines" on={two} set={setTwo} />
        </span>
        <Segmented label="Content" value={state} options={STATES} onChange={setState} />
      </div>

      <Card flush level={3} className="cc-card" aria-label="Systems" data-two={two || undefined} title="Systems" subtitle={none ? "None registered yet" : total === 1 ? "1 registered" : `${total.toLocaleString()} registered, 7 not checking in`}>
          {toolbar && !none && (
            <Toolbar className="pfk-list-toolbar" aria-label="Systems tools">
              <ToolbarContent>
                <ToolbarItem><SearchInput className="pfk-pill-search" placeholder="Filter systems" aria-label="Filter systems" value={q} onChange={(_e, v) => setQ(v)} onClear={() => setQ("")} /></ToolbarItem>
                <ToolbarItem><FilterMenu label="Tag" options={["web", "database", "batch"]} /></ToolbarItem>
                <ToolbarItem><FilterMenu label="Status" options={["Reporting", "Not checking in"]} /></ToolbarItem>
                <ToolbarItem align={{ default: "alignEnd" }}><span className="cc-sub">{shown.length === source.length ? `${total.toLocaleString()} ${total === 1 ? "system" : "systems"}` : `${shown.length} of ${total.toLocaleString()}`}</span></ToolbarItem>
                <ToolbarItem><Button variant="plain" className="pfk-btn pfk-icon pfk-md" aria-label="Export" title="Export" icon={<DownloadIcon />} /></ToolbarItem>
              </ToolbarContent>
            </Toolbar>
          )}
          <div className="cc-scroll">
            <Table aria-label="Systems" variant="compact" className="pfk-cc-table" aria-busy={state === "loading" || undefined}>
              <Thead className={heads && !none ? undefined : "pf-v6-screen-reader"}>
                <Tr>
                  {checks && <Th className="cc-pick" aria-label="Select all"><Checkbox id="cc-all" aria-label="Select all" isChecked={all ? true : picked.length > 0 ? null : false} onChange={(_e, on) => setSel(on ? shown.map((r) => r.id) : [])} /></Th>}
                  {HEADS.map((h, i) => i === 0
                    ? <Th key={h} sort={{ dir, onSort: () => setDir(dir === "asc" ? "desc" : "asc") }}>{h}</Th>
                    : <Th key={h}>{h}</Th>)}
                  <Th className="cc-num">Findings</Th>
                  <Th className="cc-more" screenReaderText="Actions" />
                </Tr>
              </Thead>
              <Tbody>
                {state === "loading" ? ROWS.map((r) => (
                  <Tr key={r.id}>{Array.from({ length: cols }, (_, i) => <Td key={i}>{i < cols - 1 && <Skeleton className="pfk-bone" width={checks && i === 0 ? "1rem" : `${[62, 48, 70, 54, 40][i % 5]}%`} screenreaderText={i === 0 ? "Loading" : undefined} />}</Td>)}</Tr>
                )) : shown.length > 0 ? shown.map((r) => {
                  const on = checks && sel.includes(r.id);
                  return (
                    <Tr key={r.id} isClickable isRowSelected={on}>
                      {checks && <Td className="cc-pick"><Checkbox id={`cc-${r.id}`} aria-label={`Select ${r.name}`} isChecked={on} onChange={(_e, v) => toggle(r.id, v)} /></Td>}
                      <Cells r={r} two={two} />
                      <Td className="cc-more"><RowMenu name={r.name} /></Td>
                    </Tr>
                  );
                }) : (
                  <Tr><Td colSpan={cols}>
                    <EmptyState titleText={none ? "No systems yet" : "No systems match"} headingLevel="h4" icon={() => <EmptyIcon title={none ? "No systems" : "No systems match"} />} variant="sm" className="pfk-cc-empty">
                      <EmptyStateBody>{none ? "Systems appear here once they are registered." : "Try a different word, or clear the filters."}</EmptyStateBody>
                      <EmptyStateFooter><Button variant="tertiary" className="pfk-btn pfk-md" onClick={none ? undefined : clear}>{none ? "Register systems" : "Clear filters"}</Button></EmptyStateFooter>
                    </EmptyState>
                  </Td></Tr>
                )}
              </Tbody>
            </Table>
          </div>
          {shown.length > 0 && state === "data" && (
            <footer className="cc-foot">
              <span className="cc-sub">1 to {shown.length} of {total.toLocaleString()}</span>
              <span className="cc-grow" />
              <Button variant="plain" size="sm" className="pfk-btn pfk-ghost" isDisabled>Previous</Button>
              <Button variant="plain" size="sm" className="pfk-btn pfk-ghost">Next</Button>
            </footer>
          )}
      </Card>
      <SelectionBar count={picked.length} noun="system" onClear={() => setSel([])} actions={[{ label: "Plan fix", onClick: () => setSel([]) }, { label: "Add tag", onClick: () => setSel([]) }]} />
    </div>
  );
}

const ROW_STATES = [["", "Default"], ["hover", "Hover"], ["focus", "Keyboard focus"], ["selected", "Selected"], ["selected hover", "Selected, hover"]] as const;

function RowStates() {
  return (
    <Card flush level={3} className="cc-card" aria-label="Row states" data-two title="Row states" subtitle="Held still, so you can compare them">
      <div className="cc-scroll"><Table aria-label="Row states" variant="compact" className="pfk-cc-table"><Tbody>
        {ROW_STATES.map(([state, label], i) => (
          <Tr key={label} isClickable data-force={state || undefined} isRowSelected={state.includes("selected")}>
            <Td className="cc-state">{label}</Td><Cells r={ROWS[i]} two />
          </Tr>
        ))}
      </Tbody></Table></div>
    </Card>
  );
}

const NEEDS = [["important", "Review rhel-prod-07", "RHEL, 38 min ago"], ["important", "CVE-2026-1842 affects 4 systems", "RHEL, 9 h ago"], ["moderate", "ocp-prod-par is in warning", "OpenShift, 3 min ago"]] as const;
const FACTS = [["Version", "4.17.6"], ["Provider", "AWS, eu-central-1"], ["Nodes", "12"], ["Support", "Standard"]] as const;

function Others() {
  return (
    <div className="cc-pair">
      <Card flush level={3} className="cc-card" aria-label="Needs attention" data-two title="Needs attention" subtitle="A list: no toolbar, no column headers">
          <DataList aria-label="Needs attention" isCompact className="pfk-cc-list">
            {NEEDS.map(([tone, title, meta]) => (
              <DataListItem key={title}>
                <DataListItemRow>
                  <DataListItemCells dataListCells={[
                    <DataListCell key="l" isFilled={false}><Lbl tone={tone}>{SEV[tone]}</Lbl></DataListCell>,
                    <DataListCell key="t"><Button variant="link" isInline className="pfk-row-link cc-main" component="a" href="#card-content" onClick={(e) => e.preventDefault()}>{title}</Button><span className="cc-sub">{meta}</span></DataListCell>,
                  ]} />
                  <DataListAction id={`need-${title}`} aria-labelledby={`need-${title}`} aria-label="Review"><Button variant="tertiary" className="pfk-btn pfk-md">Review</Button></DataListAction>
                </DataListItemRow>
              </DataListItem>
            ))}
          </DataList>
          <footer className="cc-foot"><Button variant="link" isInline className="cc-sub" component="a" href="#card-content" onClick={(e) => e.preventDefault()}>17 more in the inbox</Button></footer>
      </Card>
      <Card flush level={3} className="cc-card" aria-label="ocp-prod-east" title="ocp-prod-east" subtitle="Facts: nothing to open, so no hover">
        <DescriptionList isHorizontal isCompact className="pfk-cc-facts">
          {FACTS.map(([k, v]) => <DescriptionListGroup key={k}><DescriptionListTerm>{k}</DescriptionListTerm><DescriptionListDescription>{v}</DescriptionListDescription></DescriptionListGroup>)}
        </DescriptionList>
      </Card>
    </div>
  );
}

export function CardContentSample() {
  return (
    <div className="cc">
      <Grid />
      <RowStates />
      <Others />
    </div>
  );
}
