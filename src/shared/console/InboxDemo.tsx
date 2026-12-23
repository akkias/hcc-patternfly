"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button, DescriptionList, DescriptionListDescription, DescriptionListGroup, DescriptionListTerm, Dropdown, DropdownItem, DropdownList,
  EmptyState, EmptyStateBody, MenuToggle, Select, SelectList, SelectOption, Tab, Tabs, TabTitleText, ToggleGroup, ToggleGroupItem,
} from "@patternfly/react-core";
import AnsibleTowerIcon from "@patternfly/react-icons/dist/esm/icons/ansible-tower-icon";
import OpenshiftIcon from "@patternfly/react-icons/dist/esm/icons/openshift-icon";
import RedhatIcon from "@patternfly/react-icons/dist/esm/icons/redhat-icon";
import RhUiAiExperienceIcon from "@patternfly/react-icons/dist/esm/icons/rh-ui-ai-experience-icon";
import { toast } from "@a/data/os-store";
import { PlanFixButton } from "./ShellExtras";
import { ArrowRightIcon, BellIcon, CheckIcon, CheckCircleIcon, EllipsisHIcon, ExclamationCircleIcon, ExclamationTriangleIcon, InfoCircleIcon, RedoIcon } from "@shared/pf/pf-icons";

type Sev = "critical" | "important" | "moderate" | "low";
type Svc = "rhel" | "openshift" | "ansible";
type State = "open" | "snoozed" | "done";
type Item = { id: string; sev: Sev; svc: Svc; title: string; text: string; ago: string; fresh?: boolean; resource: string; changed: string; why: string; action: string; fix?: boolean; state: State };

const SEV: Record<Sev, { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  critical: { label: "Critical", Icon: ExclamationCircleIcon },
  important: { label: "Important", Icon: ExclamationTriangleIcon },
  moderate: { label: "Moderate", Icon: ExclamationTriangleIcon },
  low: { label: "Low", Icon: InfoCircleIcon },
};
const SVC: Record<Svc, { name: string; Icon: React.ComponentType<{ className?: string }> }> = {
  rhel: { name: "RHEL", Icon: RedhatIcon },
  openshift: { name: "OpenShift", Icon: OpenshiftIcon },
  ansible: { name: "Ansible", Icon: AnsibleTowerIcon },
};

const ITEMS: Item[] = [
  { id: "a", sev: "critical", svc: "openshift", title: "ocp-prod-west is degraded", ago: "12 min ago", text: "Control-plane node cp-west-1 stopped reporting and its etcd member became unhealthy.", resource: "Cluster · ocp-prod-west",
    changed: "Control-plane node cp-west-1 stopped reporting and its etcd member became unhealthy.", why: "With 2 of 3 etcd members left, one more failure would make the API read-only for workloads in Dublin.", action: "Investigate cluster", state: "open" },
  { id: "b", sev: "important", svc: "rhel", title: "Review rhel-prod-07, new memory leak match", ago: "51 min ago", fresh: true, text: "rhel-prod-07 started matching the cgroup v1 memory leak recommendation.", resource: "System · rhel-prod-07",
    changed: "rhel-prod-07 started matching the cgroup v1 memory leak recommendation after its last kernel update.", why: "The leak grows until the OOM killer stops the largest process, which on this host is the order service.", action: "Open system", fix: true, state: "open" },
  { id: "c", sev: "important", svc: "rhel", title: "CVE-2026-1842 affects 4 production systems", ago: "9 h ago", fresh: true, text: "Red Hat published a fixed kernel 4 days ago. Affected systems went from 1 to 4.", resource: "CVE · CVE-2026-1842",
    changed: "Red Hat published a fixed kernel 4 days ago. Affected systems went from 1 to 4.", why: "The flaw lets a local user gain root. Two of the systems are reachable from the partner network.", action: "Open CVE", fix: true, state: "open" },
  { id: "d", sev: "important", svc: "rhel", title: "21 systems: Disk reports a SMART prediction", ago: "1 d ago", fresh: true, text: "Seen on 21 systems since Monday.", resource: "Recommendation",
    changed: "Seen on 21 systems since Monday, 6 of them in the storage tier.", why: "A disk predicting failure usually fails within weeks; the storage tier has one spare per shelf.", action: "Open recommendation", state: "open" },
  { id: "e", sev: "moderate", svc: "ansible", title: "3 job templates failed overnight", ago: "14 h ago", text: "Patch kernel, Harden sshd and Enable fapolicyd stopped on the same inventory.", resource: "Saved view · Failed jobs",
    changed: "Patch kernel, Harden sshd and Enable fapolicyd stopped on the same inventory at 02:10 UTC.", why: "The same credential expired for all three; tonight's runs will stop the same way.", action: "Open jobs", state: "open" },
  { id: "f", sev: "low", svc: "openshift", title: "ocp-dev-east can update to 4.18.3", ago: "2 d ago", text: "A z-stream update with 14 fixes is available.", resource: "Cluster · ocp-dev-east",
    changed: "A z-stream update with 14 fixes is available on the stable channel.", why: "Dev runs one minor behind production; updating keeps the gap at one.", action: "Open cluster", state: "snoozed" },
  { id: "g", sev: "moderate", svc: "rhel", title: "Insights client out of date on 9 systems", ago: "3 d ago", text: "The client stopped uploading after 4.2.", resource: "Recommendation",
    changed: "The client stopped uploading after 4.2 on 9 systems.", why: "Those systems drop out of every report until the client updates.", action: "Open recommendation", fix: true, state: "done" },
];
const ACTIVITY = [
  { id: "x1", title: "Priya marked “Kernel needs a reboot” done", ago: "1 h ago", svc: "rhel" as Svc },
  { id: "x2", title: "Run “Enable fapolicyd” finished on 12 systems", ago: "3 h ago", svc: "ansible" as Svc },
  { id: "x3", title: "ocp-prod-west moved from Warning to Degraded", ago: "12 min ago", svc: "openshift" as Svc },
];
type TabId = "open" | "snoozed" | "done" | "activity";
const TABS: { id: TabId; label: string }[] = [
  { id: "open", label: "Needs decision" }, { id: "snoozed", label: "Snoozed" }, { id: "done", label: "Done" }, { id: "activity", label: "Activity" },
];

function SevMark({ sev }: { sev: Sev }) {
  const { Icon, label } = SEV[sev];
  return <span className="hcc-inbox-sev" data-sev={sev}><Icon aria-hidden />{label}</span>;
}

export type InboxTab = TabId;
export const INBOX_TABS = TABS.map((t) => t.id);

export function InboxDemo({ tab: tabProp, onTabChange, headless, wsName = "Production" }: { tab?: TabId; onTabChange?: (t: TabId) => void; headless?: boolean; wsName?: string } = {}) {
  const [items, setItems] = useState(ITEMS);
  const [tabState, setTabState] = useState<TabId>(tabProp ?? "open");
  const tab = tabProp ?? tabState;
  const setTab = (t: TabId) => { setTabState(t); onTabChange?.(t); };
  const [sev, setSev] = useState<Sev | "all">("all");
  const [svc, setSvc] = useState<Svc | "all">("all");
  const [svcOpen, setSvcOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>("a");
  const listRef = useRef<HTMLUListElement>(null);

  const counts = useMemo(() => ({
    open: items.filter((i) => i.state === "open").length,
    snoozed: items.filter((i) => i.state === "snoozed").length,
    done: items.filter((i) => i.state === "done").length,
    activity: ACTIVITY.length,
  }), [items]);
  const list = items.filter((i) => i.state === tab && (sev === "all" || i.sev === sev) && (svc === "all" || i.svc === svc));
  const item = list.find((i) => i.id === picked) ?? list[0] ?? null;

  const setState = (id: string, state: State, words: string) => {
    const before = items.find((i) => i.id === id)!;
    const at = list.findIndex((i) => i.id === id);
    setItems((x) => x.map((i) => (i.id === id ? { ...i, state } : i)));
    setPicked(list[at + 1]?.id ?? list[at - 1]?.id ?? null);
    toast({ title: words, body: before.title, action: { label: "Undo", run: () => setItems((x) => x.map((i) => (i.id === id ? { ...i, state: before.state } : i))) } });
  };
  const done = (i: Item) => setState(i.id, "done", "Marked done");
  const snooze = (i: Item) => setState(i.id, "snoozed", "Snoozed until tomorrow");

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, [contenteditable]") || e.ctrlKey || e.metaKey || e.altKey || tab === "activity") return;
    const k = e.key.toLowerCase();
    const at = item ? list.indexOf(item) : -1;
    if (k === "j" || k === "k") {
      const next = list[Math.max(0, Math.min(list.length - 1, at + (k === "j" ? 1 : -1)))];
      if (next) { setPicked(next.id); listRef.current?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)?.focus(); }
    } else if (k === "e" && item && item.state !== "done") done(item);
    else if (k === "s" && item && item.state === "open") snooze(item);
    else return;
    e.preventDefault();
  };
  useEffect(() => { if (picked && !list.some((i) => i.id === picked)) setPicked(list[0]?.id ?? null); }, [tab, sev, svc]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="hcc-inbox" aria-labelledby={headless ? "page-title" : "inbox-title"} onKeyDown={onKey}>
      {!headless && (
        <header className="hcc-inbox-head">
          <h3 id="inbox-title" className="hcc-inbox-title">Inbox</h3>
          <p className="hcc-inbox-sub">Everything in {wsName} that is waiting on a person.</p>
        </header>
      )}
      <Tabs activeKey={tab} onSelect={(_e, k) => setTab(k as TabId)} aria-label="Inbox status" className="hcc-inbox-tabs">
        {TABS.map((t) => <Tab key={t.id} eventKey={t.id} title={<TabTitleText>{t.label} <span className="hcc-inbox-count">{counts[t.id]}</span></TabTitleText>} />)}
      </Tabs>

      {tab === "activity" ? (
        <ul className="hcc-inbox-activity">
          {ACTIVITY.map((a) => { const S = SVC[a.svc]; return <li key={a.id}><BellIcon aria-hidden /><span>{a.title}<small><S.Icon aria-hidden />{S.name} · {a.ago}</small></span></li>; })}
        </ul>
      ) : (
        <>
          <div className="hcc-inbox-filters">
            <ToggleGroup isCompact className="pfk-seg" aria-label="Severity">
              <ToggleGroupItem text="All" buttonId="inbox-sev-all" isSelected={sev === "all"} onChange={() => setSev("all")} />
              {(Object.keys(SEV) as Sev[]).map((s) => (
                <ToggleGroupItem key={s} buttonId={`inbox-sev-${s}`} isSelected={sev === s} onChange={() => setSev(s)}
                  text={<span className="hcc-inbox-sevopt"><span className="hcc-sb-dot" data-sev={s === "low" ? "low" : s} />{SEV[s].label}</span>} />
              ))}
            </ToggleGroup>
            <Select isOpen={svcOpen} selected={svc} onSelect={(_e, v) => { setSvc(v as Svc | "all"); setSvcOpen(false); }} onOpenChange={setSvcOpen}
              toggle={(ref) => <MenuToggle ref={ref} onClick={() => setSvcOpen(!svcOpen)} isExpanded={svcOpen} className="hcc-inbox-svc">{svc === "all" ? "All services" : SVC[svc].name}</MenuToggle>}>
              <SelectList>
                <SelectOption value="all">All services</SelectOption>
                {(Object.keys(SVC) as Svc[]).map((s) => <SelectOption key={s} value={s}>{SVC[s].name}</SelectOption>)}
              </SelectList>
            </Select>
            <span className="hcc-inbox-keys" aria-hidden>
              <span><kbd>J</kbd>/<kbd>K</kbd> move</span><span><kbd>E</kbd> mark done</span><span><kbd>S</kbd> snooze</span>
            </span>
          </div>

          {list.length === 0 ? (
            <EmptyState titleText={tab === "open" ? "Nothing waiting on you" : tab === "snoozed" ? "Nothing snoozed" : "Nothing done yet"} headingLevel="h4" icon={CheckCircleIcon} className="hcc-inbox-empty">
              <EmptyStateBody>{sev !== "all" || svc !== "all" ? "No item matches these filters." : "New findings and changes that need a decision show up here."}</EmptyStateBody>
              {(sev !== "all" || svc !== "all") && <Button variant="link" onClick={() => { setSev("all"); setSvc("all"); }}>Clear filters</Button>}
            </EmptyState>
          ) : (
            <div className="hcc-inbox-split">
              <ul ref={listRef} className="hcc-inbox-list" role="listbox" aria-label="Items" aria-activedescendant={item ? `inbox-${item.id}` : undefined}>
                {list.map((i) => {
                  const S = SVC[i.svc]; const V = SEV[i.sev];
                  return (
                    <li key={i.id} id={`inbox-${i.id}`} data-id={i.id} role="option" aria-selected={item?.id === i.id} tabIndex={item?.id === i.id ? 0 : -1}
                      className="hcc-inbox-row" onClick={() => setPicked(i.id)} onKeyDown={(e) => { if (e.key === "Enter") setPicked(i.id); }}>
                      <span className="hcc-inbox-row-icon" data-sev={i.sev}><V.Icon aria-label={V.label} /></span>
                      <span className="hcc-inbox-row-main">
                        <span className="hcc-inbox-row-top"><strong>{i.title}</strong><small>{i.ago}</small>{i.fresh && <span className="hcc-sb-dot" data-sev="fresh" aria-label="New" />}</span>
                        <span className="hcc-inbox-row-text">{i.text}</span>
                        <span className="hcc-inbox-row-svc"><S.Icon aria-hidden />{S.name}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              {item && (
                <article className="hcc-inbox-detail" aria-label={item.title}>
                  <div className="hcc-inbox-meta"><SevMark sev={item.sev} /><span className="hcc-inbox-row-svc">{(() => { const S = SVC[item.svc]; return <><S.Icon aria-hidden />{S.name}</>; })()}</span><span>· {item.ago}</span></div>
                  <h4 className="hcc-inbox-detail-title">{item.title}</h4>
                  <p className="hcc-inbox-resource">{item.resource}</p>
                  <DescriptionList className="hcc-inbox-why">
                    <DescriptionListGroup><DescriptionListTerm>What changed</DescriptionListTerm><DescriptionListDescription>{item.changed}</DescriptionListDescription></DescriptionListGroup>
                    <DescriptionListGroup><DescriptionListTerm>Why it matters</DescriptionListTerm><DescriptionListDescription>{item.why}</DescriptionListDescription></DescriptionListGroup>
                  </DescriptionList>
                  <div className="hcc-inbox-actions">
                    {item.fix && item.state !== "done" && <PlanFixButton />}
                    <Button variant={item.fix && item.state !== "done" ? "secondary" : "primary"} icon={<ArrowRightIcon />} iconPosition="end" onClick={() => toast({ title: `${item.action} opens here` })}>{item.action}</Button>
                    {item.state === "done"
                      ? <Button variant="secondary" icon={<RedoIcon />} onClick={() => setState(item.id, "open", "Reopened")}>Reopen</Button>
                      : <Button variant="secondary" icon={<CheckIcon />} onClick={() => done(item)}>Mark done</Button>}
                    {item.state === "open" && !item.fix && <Button variant="secondary" onClick={() => snooze(item)}>Snooze</Button>}
                    {item.state === "snoozed" && <Button variant="secondary" icon={<RedoIcon />} onClick={() => setState(item.id, "open", "Brought back")}>Bring back now</Button>}
                    <Dropdown isOpen={moreOpen} onOpenChange={setMoreOpen} popperProps={{ appendTo: () => document.body }}
                      toggle={(ref) => <Button ref={ref} variant="secondary" icon={<EllipsisHIcon />} aria-label="More actions" aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)} />}>
                      <DropdownList>
                        {item.fix && item.state === "open" && <DropdownItem onClick={() => { setMoreOpen(false); snooze(item); }}>Snooze until tomorrow</DropdownItem>}
                        <DropdownItem icon={<RhUiAiExperienceIcon />} onClick={() => { setMoreOpen(false); toast({ title: "Ask opens with this item as context" }); }}>Ask about this</DropdownItem>
                      </DropdownList>
                    </Dropdown>
                  </div>
                </article>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
