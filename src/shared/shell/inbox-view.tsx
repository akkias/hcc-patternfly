"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Button, Dropdown, DropdownItem, DropdownList, EmptyState, EmptyStateBody, MenuToggle, Select, SelectList, SelectOption, Tab, Tabs,
  TabTitleText, ToggleGroup, ToggleGroupItem,
} from "@patternfly/react-core";
import RhUiAiExperienceIcon from "@patternfly/react-icons/dist/esm/icons/rh-ui-ai-experience-icon";
import { inbox, toast, useAwaySince, useHeldInbox, useNow, usePeek, type InboxItem } from "@a/data/os-store";
import { FIXTURE_NOW } from "@a/data/seed/clock";
import { FINDINGS, NOTIFICATIONS } from "@a/data/seed/records";
import { SERVICE_BY_ID } from "@a/data/seed/services";
import type { Severity, ServiceId } from "@a/data/types";
import { entityKeyFromHref, resolveLens } from "@a/lib/lens";
import { relTime } from "@a/lib/format";
import { HealthIcon, SeverityIcon } from "@a/components/app/status";
import { ServiceLogo } from "@a/components/app/service-logo";
import { ResizableSplit } from "@shared/Resizable";
import { groupNotifications } from "@shared/notifications";
import { runDurationMs, tasks } from "@shared/remediation/runs";
import { Lbl } from "@shared/pf/Lbl";
import { Alarm, Eye } from "@shared/icons";
import { ArrowRightIcon, CheckCircleIcon, CheckIcon, EllipsisHIcon, MagicIcon, RedoIcon } from "@shared/pf/pf-icons";
import { shell } from "./state";

const DAY = 86_400_000;
const WEEK = 7 * DAY;
type TabId = "open" | "snoozed" | "done" | "activity";
const TABS: { id: TabId; label: string }[] = [
  { id: "open", label: "Needs decision" }, { id: "snoozed", label: "Snoozed" }, { id: "done", label: "Done" }, { id: "activity", label: "Activity" },
];
export const INBOX_TAB_IDS = TABS.map((t) => t.id);
export type InboxTabId = TabId;
const SEVS: { id: Severity; label: string }[] = [
  { id: "critical", label: "Critical" }, { id: "important", label: "Important" }, { id: "moderate", label: "Moderate" }, { id: "low", label: "Low" },
];
const EMPTY: Record<TabId, [string, string]> = {
  open: ["You are caught up", "New findings and changes that need a decision show up here."],
  snoozed: ["Nothing snoozed", "Snooze an item to hide it until tomorrow."],
  done: ["Nothing done yet", "Items you mark done stay here for a week."],
  activity: ["No activity yet", "Events from every service show up here."],
};
const svc = (id: ServiceId) => SERVICE_BY_ID[id] ?? { id, name: id, shortName: id };
const sinceLastVisit = (away: number) => (FIXTURE_NOW - away < WEEK ? FIXTURE_NOW - 3 * WEEK : away);
const sevLabel = (s: Severity) => SEVS.find((x) => x.id === s)!.label;

function setUrl(patch: Record<string, string | null>) {
  const next = new URLSearchParams(window.location.search);
  Object.entries(patch).forEach(([k, v]) => (v === null ? next.delete(k) : next.set(k, v)));
  const q = next.toString();
  window.history.replaceState(window.history.state, "", window.location.pathname + (q ? `?${q}` : ""));
}

function Logo({ id }: { id: ServiceId }) {
  const s = SERVICE_BY_ID[id];
  return s ? <ServiceLogo service={s} className="hcc-ibx-logo" /> : null;
}

function Detail({ item, ws, now, className }: { item: InboxItem; ws: string; now: number; className: string }) {
  const [more, setMore] = useState(false);
  const peek = usePeek();
  const key = entityKeyFromHref(`/${ws}${item.action.href}`);
  const lens = useMemo(() => (key ? resolveLens(ws, key, now) : null), [ws, key, now]);
  const fix = key?.startsWith("finding:") && FINDINGS.some((f) => f.id === key.slice(8) && f.playbook);
  const fixable = !!fix && item.state !== "done";
  const href = `/${ws}${item.action.href}`;
  const s = svc(item.service);
  const done = () => { inbox.done(item.id); toast({ title: "Marked done", body: item.title, action: { label: "Undo", run: () => inbox.reopen(item.id) } }); };
  const snooze = () => { inbox.snooze(item.id, now + DAY); toast({ title: "Snoozed until tomorrow", body: item.title, action: { label: "Undo", run: () => inbox.unsnooze(item.id) } }); };
  return (
    <article className={className} aria-label={item.title}>
      <header className="hcc-ibx-dhead">
        <div className="hcc-ibx-dmeta">
          <Lbl tone={item.severity} icon={<SeverityIcon severity={item.severity} />}>{sevLabel(item.severity)}</Lbl>
          <span className="hcc-ibx-svc"><Logo id={item.service} />{s.name}</span>
          <span className="hcc-ibx-meta">· {relTime(item.updatedAt, now)}</span>
        </div>
        <h2 className="hcc-ibx-dtitle">{item.title}</h2>
        <p className="hcc-ibx-meta">{key?.startsWith("finding:") ? item.resource.kind : `${item.resource.kind} · ${item.resource.label}`}</p>
      </header>
      <dl className="hcc-ibx-why">
        <div><dt>What changed</dt><dd>{item.changed}</dd></div>
        <div><dt>Why it matters</dt><dd>{item.why}</dd></div>
      </dl>
      <div className="hcc-ibx-actions">
        {fixable && <Button variant="primary" icon={<MagicIcon />} onClick={() => {

          tasks.start({ ws, title: item.title, findingId: key?.startsWith("finding:") ? key.slice(8) : item.id, attentionId: item.id, hosts: [item.resource.label], durationMs: runDurationMs(1) });
          toast({ title: "Plan applied. The run has started", body: item.title });
        }}>Plan fix</Button>}
        <Button variant={fixable ? "tertiary" : "primary"} component={Link as unknown as "a"} {...({ href } as object)} icon={<ArrowRightIcon />} iconPosition="end">{item.action.label}</Button>
        {item.state === "done"
          ? <Button variant="tertiary" icon={<RedoIcon />} onClick={() => inbox.reopen(item.id)}>Reopen</Button>
          : <Button variant="tertiary" icon={<CheckIcon />} onClick={done}>Mark done</Button>}
        {!fixable && item.state === "open" && <Button variant="tertiary" icon={<Alarm width="1em" height="1em" className="pf-v6-svg" />} onClick={snooze}>Snooze</Button>}
        {!fixable && item.state === "snoozed" && <Button variant="tertiary" icon={<RedoIcon />} onClick={() => inbox.unsnooze(item.id)}>Bring back now</Button>}
        <Dropdown isOpen={more} onOpenChange={setMore} popperProps={{ appendTo: () => document.body }}
          toggle={(ref) => <Button ref={ref} variant="tertiary" className="hcc-ibx-more hcc-iconbtn hcc-iconbtn-round" icon={<EllipsisHIcon />} aria-label="More actions" aria-expanded={more} onClick={() => setMore((o) => !o)} />}>
          <DropdownList>
            {fixable && item.state === "open" && <DropdownItem onClick={() => { setMore(false); snooze(); }}>Snooze until tomorrow</DropdownItem>}
            {fixable && item.state === "snoozed" && <DropdownItem onClick={() => { setMore(false); inbox.unsnooze(item.id); }}>Bring back now</DropdownItem>}
            <DropdownItem icon={<RhUiAiExperienceIcon />} onClick={() => { setMore(false); shell.setAsk(true); }}>Ask about this</DropdownItem>
          </DropdownList>
        </Dropdown>
      </div>
      {lens && (
        <section className="hcc-ibx-details" aria-labelledby={`ibx-details-${item.id}`}>
          <div className="hcc-ibx-details-head">
            <h3 id={`ibx-details-${item.id}`} className="hcc-ibx-details-title">Details</h3>
            <Button variant="tertiary" size="sm" icon={<Eye width="1em" height="1em" className="pf-v6-svg" />} onClick={() => peek.open(lens.key)}>Peek</Button>
          </div>
          {lens.facts.length > 0 && (
            <dl className="hcc-ibx-facts">
              {lens.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          )}
          {lens.sections.filter((x) => x.total > 0).map((x) => (
            <section key={x.title} aria-label={x.title}>
              <h4 className="hcc-ibx-lens-head"><Logo id={x.service} />{x.title}<span className="hcc-ibx-lens-count">{x.total}</span></h4>
              <ul className="hcc-ibx-lens-rows">
                {x.rows.map((r) => (
                  <li key={r.href + r.label}>
                    <Link href={r.href} className="hcc-ibx-lens-row" title={r.label}>
                      {r.severity && <SeverityIcon severity={r.severity} className="hcc-ibx-ico" />}
                      {r.health && <HealthIcon health={r.health} className="hcc-ibx-ico" />}
                      <span className="hcc-ibx-trunc" data-mono={r.mono || undefined}>{r.label}</span>
                      {r.meta && <span className="hcc-ibx-meta">{r.meta}</span>}
                    </Link>
                  </li>
                ))}
                {x.total > x.rows.length && <li className="hcc-ibx-meta hcc-ibx-lens-more">and {x.total - x.rows.length} more on the full page</li>}
              </ul>
            </section>
          ))}
        </section>
      )}
    </article>
  );
}

export function InboxView({ ws, wsName, readOnly, tab, onTab }: { ws: string; wsName: string; readOnly?: boolean; tab: TabId; onTab: (t: TabId) => void }) {
  const now = useNow();
  const since = sinceLastVisit(useAwaySince(ws));
  const { items, held, reveal } = useHeldInbox(ws);
  const [sev, setSev] = useState<Severity | null>(null);
  const [service, setService] = useState<ServiceId | null>(null);
  const [svcOpen, setSvcOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const s = q.get("sev"); if (s && SEVS.some((x) => x.id === s)) setSev(s as Severity);
    const v = q.get("service"); if (v) setService(v as ServiceId);
    const i = q.get("item"); if (i) setPicked(i);
  }, []);

  const activity = useMemo(() => groupNotifications(NOTIFICATIONS.filter((n) => n.workspace === ws)).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)), [ws]);
  const matches = useCallback((x: { severity: string; service: string }) => (!sev || x.severity === sev) && (!service || x.service === service), [sev, service]);
  const filtered = useMemo(() => items.filter(matches), [items, matches]);
  const history = useMemo(() => activity.filter(matches), [activity, matches]);
  const rows = useMemo(() => (tab === "activity" ? [] : filtered.filter((i) => i.state === tab)), [filtered, tab]);
  const counts: Record<TabId, number> = { open: 0, snoozed: 0, done: 0, activity: history.length };
  filtered.forEach((i) => (counts[i.state] += 1));
  if (filtered.length === items.length) counts.open += held;
  const services = useMemo(() => [...new Set([...items.map((i) => i.service), ...activity.map((n) => n.service)])]
    .map((id) => ({ id, name: svc(id).name })).sort((a, b) => a.name.localeCompare(b.name)), [items, activity]);
  const filtering = !!sev || !!service;

  const selected = rows.find((r) => r.id === picked) ?? rows[0];
  const select = useCallback((id: string | null) => {
    setSeen((xs) => [...new Set([...xs, ...[selected?.id, id].filter((x): x is string => !!x)])]);
    setPicked(id);
    setUrl({ item: id });
  }, [selected]);
  const isNew = (r: InboxItem) => r.state === "open" && r.id !== selected?.id && !seen.includes(r.id) && Date.parse(r.updatedAt) > since;
  const reset = () => { setPicked(null); setOpened(null); };
  const pickSev = (s: Severity | null) => { reset(); setSev(s); setUrl({ sev: s, item: null }); };
  const pickSvc = (s: ServiceId | null) => { reset(); setService(s); setUrl({ service: s, item: null }); };
  const clear = () => { reset(); setSev(null); setService(null); setUrl({ sev: null, service: null, item: null }); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input,textarea,select,[contenteditable],[role=dialog],[role=menu],[role=listbox],[role=tablist]")) return;
      if (!selected || tab === "activity") return;
      const idx = rows.findIndex((r) => r.id === selected.id);
      const k = e.key.toLowerCase();
      if (k === "j" || k === "k") {
        const next = rows[Math.min(rows.length - 1, Math.max(0, idx + (k === "j" ? 1 : -1)))];
        if (next) { select(next.id); listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(next.id)}"]`)?.focus(); }
      } else if (k === "e" && selected.state !== "done") {
        inbox.done(selected.id);
        toast({ title: "Marked done", body: selected.title, action: { label: "Undo", run: () => inbox.reopen(selected.id) } });
        select((rows[idx + 1] ?? rows[idx - 1])?.id ?? null);
      } else if (k === "s" && selected.state === "open") {
        inbox.snooze(selected.id, now + DAY);
        toast({ title: "Snoozed until tomorrow", body: selected.title, action: { label: "Undo", run: () => inbox.unsnooze(selected.id) } });
        select((rows[idx + 1] ?? rows[idx - 1])?.id ?? null);
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, selected, tab, select, now]);

  const empty = (title: string, body: string, action?: React.ReactNode) => (
    <EmptyState titleText={title} headingLevel="h2" icon={CheckCircleIcon} className="hcc-ibx-empty">
      <EmptyStateBody>{body}</EmptyStateBody>
      {action}
    </EmptyState>
  );
  const clearBtn = <Button variant="tertiary" size="sm" onClick={clear}>Clear filters</Button>;

  return (
    <div className="hcc-ibx">
      <Tabs activeKey={tab} onSelect={(_e, k) => { reset(); onTab(k as TabId); setUrl({ item: null }); }} aria-label="Inbox views" className="hcc-ibx-tabs">
        {TABS.map((t) => <Tab key={t.id} eventKey={t.id} title={<TabTitleText>{t.label}<span className="hcc-ibx-count">{counts[t.id]}</span></TabTitleText>} />)}
      </Tabs>

      <div className="hcc-ibx-toolbar">
        <ToggleGroup isCompact className="pfk-seg hcc-ibx-seg" aria-label="Severity">
          <ToggleGroupItem text="All" buttonId="ibx-sev-all" isSelected={!sev} onChange={() => pickSev(null)} />
          {SEVS.map((s) => (
            <ToggleGroupItem key={s.id} buttonId={`ibx-sev-${s.id}`} isSelected={sev === s.id} onChange={() => pickSev(sev === s.id ? null : s.id)}
              text={<span className="hcc-ibx-sevopt"><span aria-hidden className="hcc-ibx-segdot" data-sev={s.id} />{s.label}</span>} />
          ))}
        </ToggleGroup>
        {services.length > 1 && (
          <Select isOpen={svcOpen} selected={service ?? "all"} onSelect={(_e, v) => { pickSvc(v === "all" ? null : (v as ServiceId)); setSvcOpen(false); }} onOpenChange={setSvcOpen}
            toggle={(ref) => <MenuToggle ref={ref} onClick={() => setSvcOpen((o) => !o)} isExpanded={svcOpen} className="hcc-ibx-svcsel" aria-label="Service">{service ? svc(service).name : "All services"}</MenuToggle>}>
            <SelectList>
              <SelectOption value="all">All services</SelectOption>
              {services.map((s) => <SelectOption key={s.id} value={s.id}>{s.name}</SelectOption>)}
            </SelectList>
          </Select>
        )}
        {held > 0 && <Button variant="tertiary" size="sm" onClick={reveal}>Show {held} new</Button>}
        {tab !== "activity" && rows.length > 1 && (
          <p className="hcc-ibx-keys" aria-hidden>
            <kbd>J<span className="hcc-ibx-slash">/</span>K</kbd><span>move</span><kbd>E</kbd><span>mark done</span><kbd>S</kbd><span>snooze</span>
          </p>
        )}
      </div>

      <div role="tabpanel" aria-label={TABS.find((t) => t.id === tab)!.label} className="hcc-ibx-panel">
        {tab === "activity" ? (
          history.length === 0 ? (filtering ? empty("Nothing matches these filters", "Change or clear the filters to see more.", clearBtn) : empty(...EMPTY.activity)) : (
            <ul className="hcc-ibx-card hcc-ibx-activity" aria-label="Activity">
              {history.map((n) => (
                <li key={n.id}>
                  <Link href={`/${ws}${n.href}`} className="hcc-ibx-act">
                    <SeverityIcon severity={n.severity} className="hcc-ibx-sev" />
                    <span className="hcc-ibx-text">
                      <span className="hcc-ibx-title hcc-ibx-trunc">{n.title}</span>
                      <span className="hcc-ibx-sub hcc-ibx-trunc">{n.body}</span>
                    </span>
                    <span className="hcc-ibx-actsvc"><Logo id={n.service} />{svc(n.service).shortName}</span>
                    <span className="hcc-ibx-time">{relTime(n.at, now)}</span>
                    <span className="hcc-ibx-dot" data-on={Date.parse(n.at) > since || undefined} />
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : rows.length === 0 ? (
          filtering && counts[tab] === 0 && items.some((i) => i.state === tab)
            ? empty("Nothing matches these filters", "Change or clear the filters to see more.", clearBtn)
            : tab === "open" && readOnly ? empty("No decisions here", `${wsName} is a read-only replica, so nothing in it waits on you.`) : empty(...EMPTY[tab])
        ) : (
          <div className="hcc-ibx-card hcc-ibx-split">
            <ResizableSplit id="inbox" label="Resize the list"
              list={
                <div className="hcc-ibx-pane">
                  <ul ref={listRef} className="hcc-ibx-rows" aria-label={TABS.find((t) => t.id === tab)!.label}>
                    {rows.map((r) => {
                      const on = selected?.id === r.id;
                      return (
                        <li key={r.id}>
                          <button type="button" data-id={r.id} aria-current={on ? "true" : undefined} data-opened={opened === r.id || undefined}
                            onClick={() => { select(r.id); setOpened((o) => (o === r.id ? null : r.id)); }} className="hcc-ibx-row">
                            <SeverityIcon severity={r.severity} className="hcc-ibx-sev" />
                            <span className="hcc-ibx-text">
                              <span className="hcc-ibx-line">
                                <span className="hcc-ibx-title hcc-ibx-trunc">{r.title}</span>
                                <span className="hcc-ibx-time">{r.snoozedUntil ? `back ${relTime(r.snoozedUntil, now)}` : relTime(r.updatedAt, now)}</span>
                                <span className="hcc-ibx-dot" data-on={isNew(r) || undefined}>{isNew(r) && <span className="pf-v6-screen-reader">New since your last visit</span>}</span>
                              </span>
                              <span className="hcc-ibx-sub hcc-ibx-clamp2">{r.changed}</span>
                              <span className="hcc-ibx-rowsvc"><Logo id={r.service} />{svc(r.service).shortName}</span>
                            </span>
                          </button>
                          {opened === r.id && <Detail item={r} ws={ws} now={now} className="hcc-ibx-detail hcc-ibx-inline" />}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              }
              detail={<div className="hcc-ibx-pane">{selected && <Detail key={selected.id} item={selected} ws={ws} now={now} className="hcc-ibx-detail hcc-ibx-side" />}</div>}
            />
          </div>
        )}
      </div>
    </div>
  );
}
