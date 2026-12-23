"use client";

import { createContext, useContext, useState, useSyncExternalStore } from "react";
import { Button, Divider, Dropdown, DropdownItem, DropdownList, TextInput } from "@patternfly/react-core";
import { createStore } from "@a/data/stores";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, PlusIcon, RedoIcon, ThLargeIcon, TimesIcon, UndoIcon } from "@shared/pf/pf-icons";

export type DashSection = { id: string; name: string | null; widgets: string[] };
export type DashLayout = { name: string; sections: DashSection[] };

export const DEFAULT_DASH: DashLayout = {
  name: "Catch-up",
  sections: [
    { id: "top", name: null, widgets: ["insights", "changed"] },
    { id: "needs-you", name: "Needs you", widgets: ["deadlines", "inbox"] },
    { id: "fleet", name: "Fleet health", widgets: ["rhel", "openshift", "ansible", "jump"] },
    { id: "activity", name: "Activity and spend", widgets: ["events", "subscriptions", "explore"] },
  ],
};
export const WIDGET_NAMES: Record<string, string> = {
  insights: "Insights", changed: "What changed", deadlines: "Deadlines", inbox: "Inbox", rhel: "RHEL", openshift: "OpenShift",
  ansible: "Ansible", jump: "Jump back in", events: "Events", subscriptions: "Subscriptions", explore: "Explore capabilities",
};

const store = createStore<DashLayout>("hcc.pf.dash.v1", DEFAULT_DASH, () => (typeof window === "undefined" ? undefined : window.localStorage));
export const useDash = () => useSyncExternalStore(store.subscribe, store.get, store.getServer);
export const saveDash = (d: DashLayout) => store.set(() => d);

const minStore = createStore<string[]>("hcc.pf.dash.min.v1", [], () => (typeof window === "undefined" ? undefined : window.localStorage));
export const useMinimized = () => useSyncExternalStore(minStore.subscribe, minStore.get, minStore.getServer);
export const toggleMinimized = (id: string) => minStore.set((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
export const sameDash = (a: DashLayout, b: DashLayout) => JSON.stringify(a) === JSON.stringify(b);

const where = (d: DashLayout, id: string) => {
  for (let s = 0; s < d.sections.length; s++) { const i = d.sections[s].widgets.indexOf(id); if (i >= 0) return { s, i }; }
  return null;
};
const without = (d: DashLayout, id: string): DashLayout => ({ ...d, sections: d.sections.map((s) => ({ ...s, widgets: s.widgets.filter((w) => w !== id) })) });

export function useDashDraft(saved: DashLayout) {
  const [hist, setHist] = useState<{ past: DashLayout[]; now: DashLayout; next: DashLayout[] } | null>(null);
  const change = (f: (d: DashLayout) => DashLayout) => setHist((h) => {
    if (!h) return h;
    const now = f(h.now);
    return sameDash(now, h.now) ? h : { past: [...h.past, h.now], now, next: [] };
  });
  return {
    on: !!hist,
    draft: hist?.now ?? saved,

    start: () => setHist({ past: [], now: saved.name === DEFAULT_DASH.name ? { ...saved, name: `My ${saved.name}` } : saved, next: [] }),
    stop: () => setHist(null),
    canUndo: !!hist?.past.length, canRedo: !!hist?.next.length,
    undo: () => setHist((h) => (h && h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], next: [h.now, ...h.next] } : h)),
    redo: () => setHist((h) => (h && h.next.length ? { past: [...h.past, h.now], now: h.next[0], next: h.next.slice(1) } : h)),
    rename: (name: string) => change((d) => ({ ...d, name })),
    reset: () => change((d) => ({ ...DEFAULT_DASH, name: d.name })),
    remove: (id: string) => change((d) => without(d, id)),

    add: (id: string) => change((d) => ({ ...d, sections: d.sections.map((s, i) => (i === d.sections.length - 1 ? { ...s, widgets: [...s.widgets, id] } : s)) })),

    step: (id: string, by: -1 | 1) => change((d) => {
      const at = where(d, id);
      if (!at) return d;
      const secs = d.sections.map((s) => ({ ...s, widgets: [...s.widgets] }));
      const list = secs[at.s].widgets;
      const to = at.i + by;
      if (to >= 0 && to < list.length) { [list[at.i], list[to]] = [list[to], list[at.i]]; return { ...d, sections: secs }; }
      const other = secs[at.s + by];
      if (!other) return d;
      list.splice(at.i, 1);
      if (by < 0) other.widgets.push(id); else other.widgets.unshift(id);
      return { ...d, sections: secs };
    }),

    drop: (id: string, target: { before?: string; section?: string }) => change((d) => {
      if (target.before === id) return d;
      const base = without(d, id);
      return {
        ...base,
        sections: base.sections.map((s) => {
          if (target.before && s.widgets.includes(target.before)) { const w = [...s.widgets]; w.splice(w.indexOf(target.before), 0, id); return { ...s, widgets: w }; }
          if (target.section === s.id) return { ...s, widgets: [...s.widgets, id] };
          return s;
        }),
      };
    }),
  };
}
export type DashDraft = ReturnType<typeof useDashDraft>;

export const SlotCtx = createContext<{ id: string; edit: DashDraft | null; first: boolean; last: boolean } | null>(null);
export const useSlot = () => useContext(SlotCtx);
export const DragCtx = createContext<{ dragging: string | null; set: (id: string | null) => void }>({ dragging: null, set: () => {} });

export function WidgetControls({ title }: { title: string }) {
  const slot = useSlot();
  if (!slot?.edit) return null;
  const { edit, id } = slot;
  return (
    <span className="hcc-dash-ctl">
      <Button variant="plain" size="sm" className="hcc-iconbtn" aria-label={`Move ${title} earlier`} isDisabled={slot.first} icon={<ArrowLeftIcon />} onClick={() => edit.step(id, -1)} />
      <Button variant="plain" size="sm" className="hcc-iconbtn" aria-label={`Move ${title} later`} isDisabled={slot.last} icon={<ArrowRightIcon />} onClick={() => edit.step(id, 1)} />
      <Button variant="plain" size="sm" className="hcc-iconbtn" aria-label={`Remove ${title}`} icon={<TimesIcon />} onClick={() => edit.remove(id)} />
    </span>
  );
}

export function CustomizeBar({ edit, saved, onSave }: { edit: DashDraft; saved: DashLayout; onSave: () => void }) {
  const [addOpen, setAddOpen] = useState(false);
  const used = new Set(edit.draft.sections.flatMap((s) => s.widgets));
  const spare = Object.keys(WIDGET_NAMES).filter((id) => !used.has(id));
  const isDefault = sameDash({ ...edit.draft, name: DEFAULT_DASH.name }, DEFAULT_DASH);
  const name = edit.draft.name.trim();
  return (
    <div className="hcc-dash-edit elev-card" role="toolbar" aria-label="Customize dashboard">
      <span className="hcc-dash-edit-mark" aria-hidden><ThLargeIcon /></span>
      <label htmlFor="hcc-dash-name" className="hcc-dash-edit-label">Dashboard name</label>
      <TextInput id="hcc-dash-name" className="hcc-dash-edit-name" value={edit.draft.name} onChange={(_e, v) => edit.rename(v)} validated={name ? "default" : "error"} aria-invalid={!name} />
      <span className="hcc-dash-edit-end">
        <Button variant="plain" size="sm" className="hcc-iconbtn" aria-label="Undo" isDisabled={!edit.canUndo} icon={<UndoIcon />} onClick={edit.undo} />
        <Button variant="plain" size="sm" className="hcc-iconbtn" aria-label="Redo" isDisabled={!edit.canRedo} icon={<RedoIcon />} onClick={edit.redo} />
        <Divider orientation={{ default: "vertical" }} className="hcc-dash-edit-rule" />
        <Dropdown isOpen={addOpen} onOpenChange={setAddOpen} onSelect={() => setAddOpen(false)} popperProps={{ appendTo: () => document.body, position: "end" }}
          toggle={(ref) => <Button ref={ref} variant="tertiary" size="sm" icon={<PlusIcon />} aria-expanded={addOpen} onClick={() => setAddOpen((o) => !o)}>Add widgets</Button>}>
          <DropdownList>
            {spare.length === 0 && <DropdownItem isAriaDisabled description="Remove a widget to see it here.">Every widget is on the dashboard</DropdownItem>}
            {spare.map((id) => <DropdownItem key={id} icon={<PlusIcon />} onClick={() => edit.add(id)}>{WIDGET_NAMES[id]}</DropdownItem>)}
          </DropdownList>
        </Dropdown>
        <Divider orientation={{ default: "vertical" }} className="hcc-dash-edit-rule" />
        <Button variant="link" size="sm" isDisabled={isDefault} onClick={edit.reset}>Reset to default</Button>
        <Button variant="link" size="sm" className="hcc-dash-edit-cancel" onClick={edit.stop}>Cancel</Button>
        <Button variant="primary" size="sm" icon={<CheckIcon />} isDisabled={!name || sameDash(edit.draft, saved)} onClick={onSave}>Save</Button>
      </span>
    </div>
  );
}
