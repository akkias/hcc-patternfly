"use client";

import { Tab, Tabs, TabTitleText } from "@patternfly/react-core";

export function TabLinks({ tabs, value }: { value: string; tabs: { id: string; label: string; href: string; count?: string }[] }) {
  return (
    <Tabs activeKey={value} component="nav" aria-label="Sections" className="hcc-card-tabs" inset={{ default: "insetMd" }}>
      {tabs.map((t) => (
        <Tab key={t.id} eventKey={t.id} href={t.href}
          title={<TabTitleText>{t.label}{t.count !== undefined && <span className="hcc-card-tabs-count">{t.count}</span>}</TabTitleText>} />
      ))}
    </Tabs>
  );
}
