"use client";

import { ToggleGroup, ToggleGroupItem } from "@patternfly/react-core";
import { DATA_ENABLED, DATA_SETS, setDemoData, useDemoData } from "@shared/demo-data";

export function DataToggle() {
  const current = useDemoData();
  if (!DATA_ENABLED) return null;
  return (
    <div className="pfk-data-toggle" role="group" aria-label="Demo data (development only)">
      <ToggleGroup isCompact className="pfk-seg" aria-label="Demo data">
        {DATA_SETS.map((d) => (
          <ToggleGroupItem key={d.id} text={d.name} isSelected={d.id === current} onChange={() => setDemoData(d.id)} />
        ))}
      </ToggleGroup>
    </div>
  );
}
