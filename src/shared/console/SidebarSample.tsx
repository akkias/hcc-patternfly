"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button, Nav, NavExpandable, NavItem, NavList, Popover } from "@patternfly/react-core";
import AnsibleTowerIcon from "@patternfly/react-icons/dist/esm/icons/ansible-tower-icon";
import OpenshiftIcon from "@patternfly/react-icons/dist/esm/icons/openshift-icon";
import RedhatIcon from "@patternfly/react-icons/dist/esm/icons/redhat-icon";
import { RedhatLogo } from "@a/components/logos/redhat";
import { toast } from "@a/data/os-store";
import { UserMenu, WorkspaceSelector } from "./ConsoleChrome";
import { AngleRightIcon, ArrowLeftIcon, ArrowRightIcon, BugIcon, ClusterIcon, ColumnsIcon, HomeIcon, InboxIcon, ListUlIcon, OutlinedQuestionCircleIcon, OutlinedStarIcon, PlayCircleIcon, PlusIcon, RocketIcon, ServerIcon, ShieldAltIcon, StarIcon, ThLargeIcon, RhUiThumbtackFillIcon as ThumbtackFillIcon, ExclamationTriangleIcon as WarningTriangleIcon, WrenchIcon } from "@shared/pf/pf-icons";

type Sev = "critical" | "important" | "moderate" | "fresh";
type Row = { id: string; label: string; Icon: React.ComponentType; count?: number; dot?: Sev; dotLabel?: string; keys?: string };
type Service = { id: string; name: string; Icon: React.ComponentType; dot?: Sev; dotLabel?: string; nav: { id: string; label: string; items: string[] }[] };
type Pin = {
  id: string; label: string; Icon: React.ComponentType; kind: string; note: string; dot?: Sev; dotLabel?: string; fresh?: number;
  rows?: { label: string; sev: Sev; meta: string }[]; more?: number; noun?: string; health?: string[];
  action: string;
};

const MAIN: Row[] = [
  { id: "home", label: "Home", Icon: HomeIcon, keys: "H" },
  { id: "inbox", label: "Inbox", Icon: InboxIcon, count: 21, keys: "I" },
];
const GROUPS: { id: string; label: string; rows: Row[] }[] = [
  { id: "fleet", label: "Fleet", rows: [
    { id: "systems", label: "Systems", Icon: ServerIcon },
    { id: "clusters", label: "Clusters", Icon: ClusterIcon },
    { id: "runs", label: "Automation runs", Icon: PlayCircleIcon },
  ] },
  { id: "security", label: "Security", rows: [
    { id: "recs", label: "Recommendations", Icon: ShieldAltIcon },
    { id: "vulns", label: "Vulnerabilities", Icon: BugIcon },
    { id: "compliance", label: "Compliance", Icon: WarningTriangleIcon },
  ] },
  { id: "changes", label: "Changes", rows: [{ id: "remediations", label: "Remediations", Icon: WrenchIcon }] },
];
const SERVICES: Service[] = [
  { id: "rhel", name: "RHEL", Icon: RedhatIcon, nav: [
    { id: "inventory", label: "Inventory", items: ["Systems", "Images", "Groups"] },
    { id: "security", label: "Security", items: ["Advisories", "Vulnerabilities", "Compliance", "Malware"] },
    { id: "automation", label: "Automation", items: ["Remediations", "Tasks"] },
  ] },
  { id: "openshift", name: "OpenShift", Icon: OpenshiftIcon, dot: "critical", dotLabel: "ocp-prod-west is degraded", nav: [
    { id: "clusters", label: "Clusters", items: ["Overview", "Cluster list", "Subscriptions"] },
    { id: "advisor", label: "Advisor", items: ["Recommendations", "Workloads"] },
  ] },
  { id: "ansible", name: "Ansible", Icon: AnsibleTowerIcon, nav: [
    { id: "automation", label: "Automation", items: ["Job templates", "Jobs", "Schedules"] },
    { id: "insights", label: "Insights", items: ["Reports", "Savings planner"] },
  ] },
];
const PINS: Pin[] = [
  { id: "p-recs", label: "Important recommendations", Icon: ListUlIcon, kind: "Saved view", note: "RHEL", dot: "fresh", dotLabel: "3 new since you looked", fresh: 3,
    rows: [
      { label: "firewalld is stopped", sev: "important", meta: "23 systems" },
      { label: "Disk reports a SMART prediction", sev: "important", meta: "21 systems" },
      { label: "Kernel needs a reboot", sev: "moderate", meta: "12 systems" },
    ], more: 7, noun: "recommendations", action: "Open the list" },
  { id: "p-ocp", label: "ocp-prod-west", Icon: ClusterIcon, kind: "Cluster", note: "OpenShift", dot: "critical", dotLabel: "Degraded",
    health: ["2 of 3 etcd members up", "API read-only if one more fails", "Last update 4 min ago"], action: "Investigate cluster" },
  { id: "p-jobs", label: "Failed jobs", Icon: ListUlIcon, kind: "Saved view", note: "Ansible", fresh: 10,
    rows: [
      { label: "Patch kernel on OpenShift workers (rolling)", sev: "important", meta: "#48213 · 1 h ago" },
      { label: "Harden sshd (CIS 5.2)", sev: "important", meta: "#48188 · 1 d ago" },
      { label: "Enable fapolicyd", sev: "important", meta: "#48108 · 3 d ago" },
    ], more: 7, noun: "jobs", action: "Open the list" },
];
const GUIDE = { done: 3, total: 7 };

const MIN = 224;
const MAX = 400;
const DEFAULT_WIDTH = 256;

function KeyChip({ k }: { k?: string }) {
  if (!k) return null;
  return <span className="hcc-sb-keys" aria-label={`Shortcut: G then ${k}`}><kbd>G</kbd><span>then</span><kbd>{k}</kbd></span>;
}

function Dot({ sev, label }: { sev?: Sev; label?: string }) {
  if (!sev) return null;
  return <span role="img" aria-label={label} title={label} className="hcc-sb-dot" data-sev={sev} />;
}

function RowText({ label, children }: { label: string; children?: React.ReactNode }) {
  return <span className="hcc-sb-row"><span className="hcc-sb-label">{label}</span>{children}</span>;
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  const id = useId();
  return (
    <section className="pf-v6-c-nav__section hcc-sb-section" aria-labelledby={id}>
      <div role="heading" aria-level={2} className="pf-v6-c-nav__section-title hcc-sb-section-title" id={id}><span>{title}</span>{action}</div>
      <ul className="pf-v6-c-nav__list" role="list">{children}</ul>
    </section>
  );
}

function PinPreview({ pin }: { pin: Pin }) {
  return (
    <div className="hcc-pin-peek">
      <div className="hcc-pin-peek-head">
        <pin.Icon />
        <div>
          <strong>{pin.label}</strong>
          <span>{pin.kind} · {pin.note}</span>
          {pin.fresh ? <span className="hcc-pin-peek-fresh"><Dot sev="fresh" />{pin.fresh} new since you looked</span> : null}
        </div>
      </div>
      {pin.rows && (
        <ul className="hcc-pin-peek-rows">
          {pin.rows.map((r) => <li key={r.label}><Dot sev={r.sev} label={r.sev} /><span>{r.label}<small>{r.meta}</small></span></li>)}
        </ul>
      )}
      {pin.health && <ul className="hcc-pin-peek-rows">{pin.health.map((h, i) => <li key={h}>{i === 0 && <Dot sev={pin.dot} label={pin.dotLabel} />}<span>{h}</span></li>)}</ul>}
      {pin.more ? <p className="hcc-pin-peek-more">and {pin.more} more {pin.noun}</p> : null}
      <Button variant="secondary" size="sm" icon={<ArrowRightIcon />} iconPosition="end" onClick={() => toast({ title: `${pin.label} opens here` })}>{pin.action}</Button>
    </div>
  );
}

function PinRow({ pin, current, rail, onOpen, onUnpin, onMove, onDrop, dragging, setDragging }: {
  pin: Pin; current: boolean; rail: boolean; onOpen: () => void; onUnpin: () => void;
  onMove: (by: -1 | 1) => void; onDrop: (fromId: string) => void; dragging: string | null; setDragging: (id: string | null) => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const [over, setOver] = useState(false);
  return (
    <li ref={ref} className="pf-v6-c-nav__item hcc-sb-pin" draggable={!rail} data-dragging={dragging === pin.id || undefined} data-over={(over && dragging !== pin.id) || undefined}
      onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", pin.id); setDragging(pin.id); }}
      onDragEnd={() => { setDragging(null); setOver(false); }}
      onDragOver={(e) => { if (dragging) { e.preventDefault(); setOver(true); } }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const from = e.dataTransfer.getData("text/plain"); if (from && from !== pin.id) onDrop(from); }}>
      <a href="#" className={`pf-v6-c-nav__link${current ? " pf-m-current" : ""}`} aria-current={current ? "page" : undefined} title={rail ? pin.label : undefined}
        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown" aria-description="Alt and the arrow keys move this pin"
        onKeyDown={(e) => { if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); onMove(e.key === "ArrowUp" ? -1 : 1); requestAnimationFrame(() => ref.current?.querySelector("a")?.focus()); } }}
        onClick={(e) => { e.preventDefault(); onOpen(); }}>
        <span className="pf-v6-c-nav__link-icon"><pin.Icon /></span>
        <RowText label={pin.label}><Dot sev={pin.dot ?? (pin.fresh ? "fresh" : undefined)} label={pin.dotLabel ?? (pin.fresh ? `${pin.fresh} new since you looked` : undefined)} /></RowText>
      </a>
      <Button variant="plain" size="sm" className="hcc-sb-act" icon={<ThumbtackFillIcon />} aria-label={`Unpin ${pin.label}`} onClick={onUnpin} />
      {!rail && (
        <Popover triggerRef={ref} triggerAction="hover" position="right-start" flipBehavior={["right-start", "right-end", "left-start"]} appendTo={() => document.body} showClose={false} hasAutoWidth className="hcc-pin-popover" bodyContent={<PinPreview pin={pin} />} aria-label={`${pin.label} preview`} />
      )}
    </li>
  );
}

function Edge({ width, onWidth, onFold }: { width: number; onWidth: (w: number) => void; onFold: () => void }) {
  const drag = useRef<{ x: number; w: number; moved: boolean } | null>(null);
  const clamp = (w: number) => Math.max(MIN, Math.min(MAX, Math.round(w)));
  return (
    <div
      role="separator" aria-orientation="vertical" aria-label="Resize sidebar" aria-valuemin={MIN} aria-valuemax={MAX} aria-valuenow={width} tabIndex={0}
      title="Drag to resize · click to fold · double-click to reset"
      className="hcc-sb-edge"
      onPointerDown={(e) => { drag.current = { x: e.clientX, w: width, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        if (Math.abs(e.clientX - d.x) > 3) d.moved = true;
        if (d.moved) onWidth(clamp(d.w + e.clientX - d.x));
      }}
      onPointerUp={() => { const d = drag.current; drag.current = null; if (d && !d.moved) onFold(); }}
      onDoubleClick={() => onWidth(DEFAULT_WIDTH)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onWidth(clamp(width - 16));
        else if (e.key === "ArrowRight") onWidth(clamp(width + 16));
        else if (e.key === "Enter") onFold();
        else return;
        e.preventDefault();
      }}
    />
  );
}

export function ConsoleSidebar({ folded = false, service: startService = null }: { folded?: boolean; service?: string | null }) {
  const [rail, setRail] = useState(folded);
  const [peek, setPeek] = useState(false);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const first = SERVICES.find((x) => x.id === startService)?.nav[0];
  const [at, setAt] = useState(first ? `${first.id}:${first.items[0]}` : "home");
  const [service, setService] = useState<string | null>(startService);
  const [starred, setStarred] = useState<string[]>(["rhel"]);
  const [pins, setPins] = useState(PINS);
  const [dragging, setDragging] = useState<string | null>(null);
  const movePin = (id: string, to: number) => setPins((list) => {
    const from = list.findIndex((p) => p.id === id);
    if (from < 0 || to < 0 || to >= list.length) return list;
    const next = [...list];
    const [p] = next.splice(from, 1);
    next.splice(to, 0, p);
    return next;
  });
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const s = SERVICES.find((x) => x.id === service) ?? null;
  const compact = rail && !peek;
  const go = (id: string) => setAt(id);
  const row = (r: Row) => (
    <NavItem key={r.id} itemId={r.id} isActive={at === r.id} icon={<r.Icon />} onClick={() => go(r.id)} preventDefault to="#" {...(compact ? { title: r.label } : {})}>
{[<RowText key="t" label={r.label}>{r.count !== undefined && <span className="hcc-sb-count">{r.count}</span>}<Dot sev={r.dot} label={r.dotLabel} /><KeyChip k={r.keys} /></RowText>]}
    </NavItem>
  );

  return (
    <div
      className="hcc-sb"
      data-rail={rail || undefined}
      data-peek={peek || undefined}
      style={{ "--hcc-sb--Width": `${width}px` } as React.CSSProperties}
      onPointerEnter={() => { if (rail) timer.current = window.setTimeout(() => setPeek(true), 150); }}
      onPointerLeave={() => { window.clearTimeout(timer.current); setPeek(false); }}
    >
      <div className="hcc-sb-panel">
        <div className="hcc-sb-head">
          <RedhatLogo type={compact ? "icon" : "wordmark"} title="Red Hat" className={compact ? "hcc-sb-hat" : "hcc-sb-logo"} />
          <Button variant="plain" size="sm" icon={<ColumnsIcon />} aria-label={rail ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={!rail} onClick={() => { setRail(!rail); setPeek(false); }} />
        </div>
        <div className="hcc-sb-ws">
          {compact
            ? <Button variant="plain" className="hcc-sb-ws-rail" aria-label="Workspace: Production"><span>P</span><span className="hcc-ws-dot" data-env="prod" /></Button>
            : <WorkspaceSelector />}
        </div>

        <Nav aria-label="Console" className="hcc-nav hcc-sb-nav">
          {s ? (
            <>
              <NavList>
                <NavItem itemId="back" icon={<ArrowLeftIcon />} className="hcc-sb-back" onClick={() => { setService(null); setAt("home"); }} preventDefault to="#">
{[<RowText key="t" label="Console" />]}
                </NavItem>
              </NavList>
              <div className="hcc-sb-service">
                <s.Icon />
                <span className="hcc-sb-label">{s.name}</span>
                <Button variant="plain" size="sm" className="hcc-sb-star" aria-pressed={starred.includes(s.id)}
                  aria-label={starred.includes(s.id) ? `Remove star from ${s.name}` : `Star ${s.name}`}
                  icon={starred.includes(s.id) ? <StarIcon /> : <OutlinedStarIcon />}
                  onClick={() => setStarred((x) => (x.includes(s.id) ? x.filter((i) => i !== s.id) : [...x, s.id]))} />
              </div>
              <NavList>
                {s.nav.map((g, gi) => (
                  <NavExpandable key={g.id} title={<RowText label={g.label} />} isExpanded={gi === 0} isActive={g.items.some((i) => `${g.id}:${i}` === at)}>
                    {g.items.map((i) => (
                      <NavItem key={i} itemId={`${g.id}:${i}`} isActive={at === `${g.id}:${i}`} onClick={() => go(`${g.id}:${i}`)} preventDefault to="#">{i}</NavItem>
                    ))}
                  </NavExpandable>
                ))}
              </NavList>
            </>
          ) : (
            <>
              <NavList>
                {MAIN.map(row)}
                {GUIDE.done < GUIDE.total && (
                  <NavItem itemId="guide" isActive={at === "guide"} icon={<RocketIcon />} onClick={() => go("guide")} preventDefault to="#">
{[<RowText key="t" label="Get started"><span className="hcc-sb-count" aria-label={`${GUIDE.done} of ${GUIDE.total} done`}>{GUIDE.done}/{GUIDE.total}</span></RowText>]}
                  </NavItem>
                )}
              </NavList>
              {GROUPS.map((g) => <Section key={g.id} title={g.label}>{g.rows.map(row)}</Section>)}
              <Section title="Services">
                {SERVICES.map((x) => (
                  <NavItem key={x.id} itemId={x.id} icon={<x.Icon />} onClick={() => { setService(x.id); setAt(`${x.nav[0].id}:${x.nav[0].items[0]}`); }} preventDefault to="#" {...(compact ? { title: x.name } : {})}>
{[<RowText key="t" label={x.name}><Dot sev={x.dot} label={x.dotLabel} /><AngleRightIcon className="hcc-sb-go" aria-hidden /></RowText>]}
                  </NavItem>
                ))}
                <NavItem itemId="all" icon={<ThLargeIcon />} isActive={at === "all"} onClick={() => go("all")} preventDefault to="#">
{[<RowText key="t" label="All services"><KeyChip k="S" /></RowText>]}</NavItem>
              </Section>
            </>
          )}
          <Section
            title="Pinned"
            action={<Button variant="plain" size="sm" className="hcc-sb-add" icon={<PlusIcon />} aria-label="Pin this page" onClick={() => toast({ title: "Pinned the page you are on" })} />}
          >
            {pins.length === 0 && <li className="hcc-sb-empty">Pin a page, filter or record from its title bar.</li>}
            {pins.map((p) => (
              <PinRow key={p.id} pin={p} rail={compact} current={at === p.id} onOpen={() => go(p.id)} dragging={dragging} setDragging={setDragging}
                onMove={(by) => movePin(p.id, pins.indexOf(p) + by)} onDrop={(from) => movePin(from, pins.indexOf(p))}
                onUnpin={() => { setPins((x) => x.filter((i) => i.id !== p.id)); toast({ title: `Unpinned ${p.label}`, action: { label: "Undo", run: () => setPins(PINS) } }); }} />
            ))}
          </Section>
        </Nav>

        <div className="hcc-sb-foot">
          <Nav aria-label="Help" className="hcc-nav hcc-sb-nav">
            <NavList>
              <NavItem itemId="help" icon={<OutlinedQuestionCircleIcon />} onClick={() => toast({ title: "Help opens here" })} preventDefault to="#">
{[<RowText key="t" label="Help" />]}</NavItem>
            </NavList>
          </Nav>
          <div className="hcc-sb-account"><UserMenu /></div>
        </div>
      </div>
      {!rail && <Edge width={width} onWidth={setWidth} onFold={() => setRail(true)} />}
    </div>
  );
}

export function SidebarStage({ folded, service }: { folded?: boolean; service?: string | null }) {
  return (
    <div className="hcc-sb-stage">
      <ConsoleSidebar folded={folded} service={service} />
      <div className="hcc-sb-page" aria-hidden>
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
