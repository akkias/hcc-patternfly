"use client";

import { useEffect, useState } from "react";
import { MenuToggle, Select, SelectList, SelectOption, ToggleGroup, ToggleGroupItem } from "@patternfly/react-core";
import { useIconSetting } from "@shared/icon-set";
import { ICON_SETS, type IconSetId } from "@shared/icon-sets";
import { APPEARANCE, readAppearance, setAppearance, type AppearanceKey, type AppearanceState } from "@shared/appearance";
import { AngleDownIcon as ChevronDownIcon } from "@shared/pf/pf-icons";

const LABELS: Record<AppearanceKey, string> = { shell: "Layout", theme: "Theme", glass: "Glass", material: "Material", backdrop: "Background", density: "Density", weight: "Text weight" };

function IconsControl() {
  const { set, change } = useIconSetting();
  const [open, setOpen] = useState(false);
  return (
    <div className="pfk-appearance-item">
      <span id="appearance-icons" className="pfk-appearance-label">Icons</span>
      <Select
        isOpen={open}
        selected={set}
        onSelect={(_e, v) => { change(v as IconSetId); setOpen(false); }}
        onOpenChange={setOpen}
        toggle={(ref) => <MenuToggle ref={ref} className="pfk-filter-toggle" aria-labelledby="appearance-icons appearance-icons-value" onClick={() => setOpen(!open)} isExpanded={open}><span id="appearance-icons-value">{ICON_SETS.find((s) => s.id === set)?.name}</span><ChevronDownIcon aria-hidden className="pfk-filter-chevron" /></MenuToggle>}
      >
        <SelectList>{ICON_SETS.map((s) => <SelectOption key={s.id} value={s.id}>{s.name}</SelectOption>)}</SelectList>
      </Select>
    </div>
  );
}

export function AppearanceBar() {
  const [state, setState] = useState<AppearanceState | null>(null);
  useEffect(() => {
    const read = () => setState(readAppearance());
    read();
    window.addEventListener("hcc-appearance", read);
    return () => window.removeEventListener("hcc-appearance", read);
  }, []);
  if (!state) return <div className="pfk-appearance" aria-hidden />;

  const pick = <K extends AppearanceKey>(key: K, value: AppearanceState[K]) => {
    setAppearance(key, value);
    setState((s) => (s ? { ...s, [key]: value } : s));
  };
  const keys = (Object.keys(APPEARANCE) as AppearanceKey[]).filter((k) => k !== "backdrop" || state.material === "colour");

  return (
    <div className="pfk-appearance" role="group" aria-label="Appearance">
      {keys.map((key) => (
        <div key={key} className="pfk-appearance-item">
          <span id={`appearance-${key}`} className="pfk-appearance-label">{LABELS[key]}</span>
          <ToggleGroup isCompact className="pfk-seg" aria-labelledby={`appearance-${key}`}>
            {APPEARANCE[key].options.map((o) => (
              <ToggleGroupItem
                key={o.id}
                text={o.name}
                buttonId={`appearance-${key}-${o.id}`}
                isSelected={state[key] === o.id}
                onChange={() => pick(key, o.id as AppearanceState[typeof key])}
              />
            ))}
          </ToggleGroup>
        </div>
      ))}
      <IconsControl />
    </div>
  );
}
