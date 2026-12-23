"use client";

import { useState } from "react";
import type { CheckSection } from "@shared/ComponentCheck";
import { Archive, Trash, Wrench } from "@shared/icons";
import { Button } from "@patternfly/react-core";
import { Checkbox } from "@patternfly/react-core";
import { Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table/dist/esm/components/Table";
import { Card, KitTable } from "./kit";
import { SelectionBar } from "./SelectionBar";
import s from "./demos.module.css";

const ROWS = [["rhel-prod-01", "RHEL 9.6", "Payments"], ["rhel-prod-02", "RHEL 9.6", "Payments"], ["rhel-stage-db-01", "RHEL 9.4", "Data"], ["ocp-worker-7", "RHEL 9.4", "Platform"], ["idm-replica-02", "RHEL 9.6", "Identity"]] as const;

function TableDemo() {
  const [on, setOn] = useState<string[]>([]);
  const [said, setSaid] = useState("Tick rows to act on several at once. Escape clears them.");
  const all = on.length === ROWS.length;
  const act = (verb: string) => () => { setSaid(`${on.length} ${on.length === 1 ? "system" : "systems"} ${verb}.`); setOn([]); };
  return (
    <div className={s.stack}>
      <p className={s.muted} role="status">{said}</p>
      <div>
        <Card flush title="Systems" count={ROWS.length}>
          <KitTable label="Systems">
            <Thead><Tr>
              <Th className="pf-v6-c-table__check" aria-label="Select all"><Checkbox id="sel-all" aria-label="Select all" isChecked={all ? true : on.length ? null : false} onChange={(_e, v) => setOn(v ? ROWS.map((r) => r[0]) : [])} /></Th>
              <Th>Name</Th><Th>OS</Th><Th>Group</Th>
            </Tr></Thead>
            <Tbody>
              {ROWS.map(([n, os, g]) => (
                <Tr key={n} isSelectable isRowSelected={on.includes(n)}>
                  <Td className="pf-v6-c-table__check"><Checkbox id={`sel-${n}`} aria-label={`Select ${n}`} isChecked={on.includes(n)} onChange={(_e, v) => setOn((l) => (v ? [...l, n] : l.filter((x) => x !== n)))} /></Td>
                  <Td dataLabel="Name">{n}</Td><Td dataLabel="OS">{os}</Td><Td dataLabel="Group">{g}</Td>
                </Tr>
              ))}
            </Tbody>
          </KitTable>
        </Card>
        <SelectionBar count={on.length} noun="system" onClear={() => setOn([])} actions={[{ label: "Apply patches", icon: Wrench, onClick: act("queued for patching") }, { label: "Archive", icon: Archive, onClick: act("archived") }, { label: "Remove", icon: Trash, danger: true, onClick: act("removed") }]} />
      </div>
    </div>
  );
}

function InlineDemo() {
  const [n, setN] = useState(3);
  return (
    <div className={s.stack}>
      <SelectionBar variant="inline" count={n} noun="system" onClear={() => setN(0)} actions={[{ label: "Select one more", onClick: () => setN((c) => c + 1) }, { label: "Remove", icon: Trash, danger: true, onClick: () => setN(0) }]} />
      {n === 0 && <Button variant="secondary" size="sm" className="pf-v6-u-align-self-flex-start" onClick={() => setN(3)}>Select 3 systems</Button>}
    </div>
  );
}

export const selectionSection: CheckSection = {
  id: "selection-bar", title: "Table selection bar",
  note: "Shows only while rows are ticked and floats over the bottom of the list, so nothing moves. The count rolls as it changes. Every list with checkboxes uses it.",
  rows: [{ label: "On a table", items: <TableDemo /> }, { label: "In the page", items: <InlineDemo /> }],
};
