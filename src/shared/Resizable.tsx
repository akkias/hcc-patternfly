"use client";

import { useEffect, useState } from "react";
import { Card, ToggleGroup, ToggleGroupItem } from "@patternfly/react-core";
import { Group, Panel, Separator, useGroupRef } from "react-resizable-panels";

type Direction = "horizontal" | "vertical";

export function ResizableGroup({ direction = "horizontal", card, children, className = "" }: { direction?: Direction;  card?: boolean; children: React.ReactNode; className?: string }) {
  const group = <Group orientation={direction} className="rs-group" resizeTargetMinimumSize={{ coarse: 44, fine: 24 }}>{children}</Group>;
  return card ? <Card className={`rs-card ${className}`}>{group}</Card> : group;
}

export function ResizablePanel({ size, min = 15, tone, children }: { size: number; min?: number;  tone?: "quiet"; children: React.ReactNode }) {
  return <Panel defaultSize={`${size}%`} minSize={`${min}%`} className="rs-panel" data-tone={tone}>{children}</Panel>;
}

export function ResizableHandle({ label }: { label: string }) {
  return (
    <Separator className="rs-handle" aria-label={label}>
      <span className="rs-grip" aria-hidden><i /><i /><i /></span>
    </Separator>
  );
}

export function ResizableSplit({ id, label, list, detail, size = 36, min = 24, max = 60 }: { id: string; label: string; list: React.ReactNode; detail: React.ReactNode; size?: number; min?: number; max?: number }) {
  const group = useGroupRef();
  const key = `hcc-split-${id}`;
  useEffect(() => {
    const saved = Number(localStorage.getItem(key));
    if (saved >= min && saved <= max) group.current?.setLayout({ list: saved, detail: 100 - saved });
  }, [group, key, min, max]);
  return (
    <div className="rs-split">
      <Group className="rs-group" groupRef={group} resizeTargetMinimumSize={{ coarse: 44, fine: 24 }} onLayoutChanged={(layout, meta) => { if (meta.isUserInteraction) localStorage.setItem(key, String(Math.round(layout.list * 10) / 10)); }}>
        <Panel id="list" defaultSize={`${size}%`} minSize={`${min}%`} maxSize={`${max}%`} className="rs-panel">{list}</Panel>
        <ResizableHandle label={label} />
        <Panel id="detail" defaultSize={`${100 - size}%`} className="rs-panel">{detail}</Panel>
      </Group>
    </div>
  );
}

const Pane = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="rs-pane"><div role="heading" aria-level={4} className="rs-title">{title}</div>{children}</div>;
const Services = () => <Pane title="Services"><ul><li>Overview</li><li>Inventory</li><li>Advisor</li><li>Vulnerability</li></ul></Pane>;
const Finding = () => <Pane title="Clock drift above 500 ms"><p>12 systems are affected.</p></Pane>;
const Output = () => <Pane title="Output"><p>Playbook check passed.</p></Pane>;

const VIEWS = [["horizontal", "Horizontal"], ["vertical", "Vertical"], ["nested", "Nested"]] as const;

export function ResizableSample() {
  const [view, setView] = useState<(typeof VIEWS)[number][0]>("nested");
  return (
    <div className="rs-sample">
      {view === "horizontal" && (
        <ResizableGroup card key="h">
          <ResizablePanel size={26} tone="quiet"><Services /></ResizablePanel>
          <ResizableHandle label="Resize the services panel" />
          <ResizablePanel size={74} min={30}><Finding /></ResizablePanel>
        </ResizableGroup>
      )}
      {view === "vertical" && (
        <ResizableGroup card direction="vertical" key="v">
          <ResizablePanel size={64} min={30}><Finding /></ResizablePanel>
          <ResizableHandle label="Resize the output panel" />
          <ResizablePanel size={36} min={28} tone="quiet"><Output /></ResizablePanel>
        </ResizableGroup>
      )}
      {view === "nested" && (
        <ResizableGroup card key="n">
          <ResizablePanel size={26} tone="quiet"><Services /></ResizablePanel>
          <ResizableHandle label="Resize the services panel" />
          <ResizablePanel size={74} min={30}>
            <ResizableGroup direction="vertical">
              <ResizablePanel size={64} min={30}><Finding /></ResizablePanel>
              <ResizableHandle label="Resize the output panel" />
              <ResizablePanel size={36} min={28} tone="quiet"><Output /></ResizablePanel>
            </ResizableGroup>
          </ResizablePanel>
        </ResizableGroup>
      )}
      <ToggleGroup isCompact className="pfk-seg" aria-label="Layout">
        {VIEWS.map(([id, label]) => <ToggleGroupItem key={id} text={label} buttonId={`rs-view-${id}`} isSelected={view === id} onChange={() => setView(id)} />)}
      </ToggleGroup>
    </div>
  );
}
