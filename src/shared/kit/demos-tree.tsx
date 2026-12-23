"use client";

import { useRef, useState } from "react";
import type { CheckSection } from "@shared/ComponentCheck";
import { TriangleAlert } from "@shared/icons";
import { InlineEdit } from "./InlineEdit";
import { TreeTable, type TreeColumn, type TreeNode } from "./TreeTable";
import s from "./demos.module.css";

type Infra = { name: string; kind: "Cluster" | "Node pool" | "Node"; status: "Ready" | "Degraded" | "Not ready"; version: string; cpu: number; nodes: number };
const infra = (id: string, d: Infra, hasChildren = d.kind !== "Node"): TreeNode<Infra> => ({ id, data: d, hasChildren });

const CLUSTERS: TreeNode<Infra>[] = [
  infra("ocp-prod-us-east", { name: "ocp-prod-us-east", kind: "Cluster", status: "Ready", version: "4.19.3", cpu: 61, nodes: 9 }),
  infra("ocp-edge-retail", { name: "ocp-edge-retail", kind: "Cluster", status: "Degraded", version: "4.18.11", cpu: 78, nodes: 6 }),
  infra("ocp-long", { name: "ocp-prod-eu-central-1-payments-settlement-and-reconciliation-disaster-recovery-standby", kind: "Cluster", status: "Ready", version: "4.19.3", cpu: 34, nodes: 6 }),
  infra("ocp-dev-sandbox", { name: "ocp-dev-sandbox", kind: "Cluster", status: "Ready", version: "4.20.0", cpu: 12, nodes: 3 }),
];
const POOLS = [["control-plane", 3, 42], ["worker-general", 3, 67], ["worker-gpu", 3, 88]] as const;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
function childrenOf(n: TreeNode<Infra>): TreeNode<Infra>[] {
  if (n.data.kind === "Cluster") {
    const pools = n.id === "ocp-dev-sandbox" ? POOLS.slice(0, 1) : n.id === "ocp-prod-us-east" ? POOLS : POOLS.slice(0, 2);
    return pools.map(([name, nodes, cpu], i) => infra(`${n.id}/${name}`, { name, kind: "Node pool", status: n.data.status === "Degraded" && i === 1 ? "Degraded" : "Ready", version: n.data.version, cpu, nodes }));
  }
  return Array.from({ length: n.data.nodes }, (_, i) => {
    const bad = n.data.status === "Degraded" && i === 2;
    const short = n.data.name.replace("control-plane", "master").replace("worker-", "");
    return infra(`${n.id}/${i}`, { name: `${short}-${String(i + 1).padStart(2, "0")}.${n.id.split("/")[0]}.example.com`, kind: "Node", status: bad ? "Not ready" : "Ready", version: `RHCOS ${n.data.version.slice(0, 4)}`, cpu: Math.min(99, n.data.cpu + [-9, 4, 11][i % 3]), nodes: 0 });
  });
}

const Status = ({ value }: { value: Infra["status"] }) =>
  value === "Ready" ? <span>Ready</span> : (
    <span className="hcc-tree-status" data-sev={value === "Not ready" ? "critical" : "important"}><TriangleAlert aria-hidden />{value}</span>
  );

const INFRA_COLUMNS: TreeColumn<Infra>[] = [
  { id: "name", header: "Name", sortValue: (d) => d.name, cell: (n) => <><span className="hcc-tree-name" title={n.data.name}>{n.data.name}</span>{n.data.kind !== "Node" && <span className="hcc-tree-meta">{n.data.nodes} nodes</span>}</> },
  { id: "kind", header: "Type", width: "7rem", cell: (n) => n.data.kind },
  { id: "status", header: "Status", width: "8rem", sortValue: (d) => d.status, cell: (n) => <Status value={n.data.status} /> },
  { id: "version", header: "Version", width: "8rem", cell: (n) => n.data.version },
  { id: "cpu", header: "CPU", width: "6.5rem", align: "end", sortValue: (d) => d.cpu, cell: (n) => `${n.data.cpu}%` },
];

export function ClusterTreeDemo() {
  const failed = useRef(false);
  const [opened, setOpened] = useState("");
  const load = async (n: TreeNode<Infra>) => {
    await wait(n.data.kind === "Cluster" ? 1100 : 700);

    if (n.id === "ocp-edge-retail" && !failed.current) { failed.current = true; throw new Error("The cluster API did not answer in time."); }
    return childrenOf(n);
  };
  return (
    <div className={s.stack}>
      <TreeTable label="Clusters" columns={INFRA_COLUMNS} nodes={CLUSTERS} getName={(n) => n.data.name} loadChildren={load} childNoun="children" onOpen={(n) => setOpened(n.data.name)} maxHeight="26rem" />
      <p className={s.muted}>{opened ? `Opened ${opened}.` : "Expand ocp-edge-retail to see a failed load. Press Enter on a row, or double-click it, to open it."}</p>
    </div>
  );
}

type Inv = { name: string; kind: string; systems: number; os: string; seen: string };
const sys = (name: string, os: string, seen: string): TreeNode<Inv> => ({ id: name, data: { name, kind: "System", systems: 1, os, seen } });
const branch = (id: string, name: string, kind: string, children: TreeNode<Inv>[]): TreeNode<Inv> => ({
  id, children, data: { name, kind, systems: children.reduce((a, c) => a + c.data.systems, 0), os: "", seen: "" },
});
const ORG: TreeNode<Inv>[] = [
  branch("org", "Example Corp", "Organization", [
    branch("ws-prod", "Production", "Workspace", [
      branch("g-payments", "Payments", "Group", [sys("rhel-prod-01", "RHEL 9.6", "4 minutes ago"), sys("rhel-prod-02", "RHEL 9.6", "6 minutes ago"), sys("rhel-prod-03", "RHEL 9.4", "2 hours ago")]),
      branch("g-identity", "Identity", "Group", [sys("idm-prod-01", "RHEL 10.0", "1 minute ago"), sys("idm-prod-02", "RHEL 10.0", "3 minutes ago")]),
      branch("g-data", "Data platform", "Group", [sys("pg-prod-primary", "RHEL 9.6", "9 minutes ago"), sys("pg-prod-replica-01", "RHEL 9.6", "9 minutes ago"), sys("kafka-prod-01", "RHEL 8.10", "Yesterday")]),
    ]),
    branch("ws-stage", "Staging", "Workspace", [
      branch("g-stage-apps", "Applications", "Group", [sys("rhel-stage-01", "RHEL 9.6", "12 minutes ago"), sys("rhel-stage-02", "RHEL 10.0", "3 days ago")]),
    ]),
    branch("ws-edge", "Edge", "Workspace", [
      branch("g-retail", "Retail stores", "Group", [sys("edge-store-0412", "RHEL 9.4", "18 minutes ago"), sys("edge-store-0413", "RHEL 9.4", "21 minutes ago"), sys("edge-store-0977", "RHEL 9.4", "5 days ago")]),
    ]),
  ]),
];
const INV_COLUMNS: TreeColumn<Inv>[] = [
  { id: "name", header: "Name", sortValue: (d) => d.name, cell: (n) => <><span className="hcc-tree-name">{n.data.name}</span>{n.data.kind !== "System" && <span className="hcc-tree-meta">{n.data.kind}</span>}</> },
  { id: "systems", header: "Systems", width: "7rem", align: "end", sortValue: (d) => d.systems, cell: (n) => (n.data.kind === "System" ? "" : n.data.systems) },
  { id: "os", header: "OS", width: "8rem", sortValue: (d) => d.os, cell: (n) => n.data.os },
  { id: "seen", header: "Last seen", width: "10rem", cell: (n) => n.data.seen },
];
const SYSTEM_IDS = new Set(["rhel-prod-01", "rhel-prod-02", "rhel-prod-03", "idm-prod-01", "idm-prod-02", "pg-prod-primary", "pg-prod-replica-01", "kafka-prod-01", "rhel-stage-01", "rhel-stage-02", "edge-store-0412", "edge-store-0413", "edge-store-0977"]);

export function InventoryTreeDemo() {
  const [selected, setSelected] = useState<string[]>(["rhel-prod-01", "rhel-prod-02", "idm-prod-01", "idm-prod-02", "g-identity"]);
  const n = selected.filter((id) => SYSTEM_IDS.has(id)).length;
  return (
    <div className={s.stack}>
      <TreeTable label="Inventory by workspace" columns={INV_COLUMNS} nodes={ORG} getName={(x) => x.data.name} selectable selected={selected} onSelectedChange={setSelected} defaultExpanded={["org", "ws-prod", "g-payments", "g-identity"]} maxHeight="22rem" />
      <p className={s.muted}>{n === 0 ? "No systems selected." : `${n} of 13 systems selected.`}</p>
    </div>
  );
}

export function EmptyTreeDemo() {
  return <TreeTable label="Clusters" columns={INFRA_COLUMNS} nodes={[]} getName={(n) => n.data.name} empty="No clusters are registered yet. Clusters you connect show up here." />;
}

export function InlineEditDemo({ variant = "title", initial, label, mode = "ok", required, maxLength, disabled }: {
  variant?: "title" | "body"; initial: string; label: string; mode?: "ok" | "fail"; required?: boolean; maxLength?: number; disabled?: boolean;
}) {
  const [value, setValue] = useState(initial);
  const onSave = async (next: string) => {
    await wait(900);
    if (mode === "fail") throw new Error("The inventory service returned 503.");
    setValue(next);
  };
  return <InlineEdit variant={variant} value={value} onSave={onSave} label={label} required={required} maxLength={maxLength} disabled={disabled} />;
}

export const treeSections: CheckSection[] = [
  {
    id: "tree-table",
    title: "Tree table",
    note: "A table whose first column is a tree. Children load the first time a row is expanded, with a loading row and, if that fails, an error row with Retry. Sorting reorders rows inside each level and keeps the hierarchy; ticking a parent ticks everything under it, and a parent with only some children ticked shows a dash. Keys: Up and Down move between rows, Right expands or enters, Left collapses or goes to the parent, Home and End jump to the ends, * expands every sibling, Space toggles selection and Enter opens the row or retries a failed load.",
    rows: [
      { label: "Lazy children, one failing branch", items: <ClusterTreeDemo /> },
      { label: "Selection, sticky header", items: <InventoryTreeDemo /> },
      { label: "Empty", items: <EmptyTreeDemo /> },
    ],
  },
  {
    id: "inline-edit",
    title: "Inline edit",
    note: "Click a value, or press Enter or F2 while it has focus, to edit it in place. Enter saves and Escape cancels; in the body variant Shift+Enter adds a line. Leaving the field saves as well. A failed save puts the old value back, says so with Retry, and keeps what you typed for the next attempt.",
    rows: [
      { label: "Title", items: <InlineEditDemo initial="rhel-prod-01" label="Display name" required maxLength={64} /> },
      { label: "Title, very long value", items: <InlineEditDemo initial="rhel-prod-eu-central-1-payments-settlement-and-reconciliation-batch-worker-standby-07.internal.example.com" label="Display name" required /> },
      { label: "Body", items: <InlineEditDemo variant="body" initial={"Systems that run card payments and settlement.\nPatched in the Tuesday 02:00 UTC window; owned by the Payments platform team."} label="Group description" /> },
      { label: "Save fails", items: <InlineEditDemo initial="edge-store-0412" label="Display name" mode="fail" /> },
      { label: "Validation: required, 24 characters at most", items: <InlineEditDemo initial="Retail stores" label="Group name" required maxLength={24} /> },
      { label: "Empty and disabled", items: <div className={s.stack}><InlineEditDemo variant="body" initial="" label="Group description" /><InlineEditDemo initial="idm-prod-01" label="Display name" disabled /></div> },
    ],
  },
];
