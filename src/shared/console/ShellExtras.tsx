"use client";

import { useEffect, useState } from "react";
import { Button, Popover } from "@patternfly/react-core";
import { toast } from "@a/data/os-store";
import { HeaderTip } from "./HeaderAction";
import { ArrowLeftIcon, CalendarCheckIcon, LockIcon, MagicIcon } from "@shared/pf/pf-icons";

const HOUR = 3_600_000;
const utc = (t: number) => new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(t);

export function FreezeChip({ inHours = 8, lastsHours = 48 }: { inHours?: number; lastsHours?: number }) {
  const [now, setNow] = useState(0);
  useEffect(() => setNow(Date.now()), []);
  if (!now) return null;
  const start = now + inHours * HOUR;
  const end = start + lastsHours * HOUR;
  const active = inHours <= 0;
  const left = active ? `${Math.round((end - now) / HOUR)} h` : `${inHours} h`;
  const words = active ? `Change freeze · ${left} left` : `Change freeze in ${left}`;
  return (
    <Popover position="bottom-end" hasAutoWidth appendTo={() => document.body} aria-label="Change freeze"
      bodyContent={
        <div className="hcc-freeze-pop">
          <span className="hcc-freeze-ref">CHG0041187</span>
          <strong>Year-end change freeze</strong>
          <p>{utc(start)} to {utc(end)} UTC. {active ? "Changes to this workspace need an emergency approval." : "Remediation you start now is checked against this window before it runs."}</p>
        </div>
      }>
      <HeaderTip content={`${words} · ${utc(start)} to ${utc(end)} UTC`}><Button variant="plain" className="hcc-tool hcc-hdr-action hcc-freeze" data-active={active || undefined} aria-label={words} icon={<CalendarCheckIcon />}>
        <span className="hcc-freeze-text">{active ? `Freeze · ${left.replace(" ", "")} left` : `Freeze in ${left.replace(" ", "")}`}</span>
      </Button></HeaderTip>
    </Popover>
  );
}

export function PlanFixButton({ size }: { size?: "sm" }) {
  const [started, setStarted] = useState<number | null>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    if (started === null) return;
    const id = window.setInterval(() => {
      const v = Math.min(100, Math.round(((Date.now() - started) / 30_000) * 100));
      setP(v);
      if (v >= 100) { window.clearInterval(id); setStarted(null); setP(0); toast({ title: "Fixed on 23 systems", tone: "success" }); }
    }, 500);
    return () => window.clearInterval(id);
  }, [started]);
  const running = started !== null;
  return (
    <Button variant="tertiary" size={size} className="hcc-planfix" data-running={running || undefined} icon={<MagicIcon />}
      onClick={() => (running ? toast({ title: "The run opens in Runs you started" }) : (setStarted(Date.now()), setP(0), toast({ title: "Plan applied. The run has started" })))}>
      <span className="hcc-planfix-label">{running ? `Fixing · ${p}%` : "Plan fix"}</span>
    </Button>
  );
}

export function ReturnBar({ service = "RHEL", title = "Recommendations" }: { service?: string; title?: string }) {
  return (
    <div className="hcc-return">
      <Button variant="plain" size="sm" icon={<ArrowLeftIcon />} onClick={() => toast({ title: `Back to ${service} · ${title}` })}>
        <span className="hcc-return-from">Back to {service} ›</span> <span className="hcc-return-title">{title}</span>
      </Button>
    </div>
  );
}

export const READ_ONLY_REASON = "Not available in a read-only replica";

export function ReadOnlyNote({ name = "Retail edge" }: { name?: string }) {
  return (
    <div role="note" className="hcc-ro">
      <LockIcon aria-hidden />
      <p><span className="pf-v6-screen-reader">{name}: </span><strong>Read-only replica.</strong> You can look and plan, not change.</p>
    </div>
  );
}

export function NoteStage({ kind }: { kind: "return" | "read-only" }) {
  return (
    <div className="hcc-cb-stage hcc-note-stage">
      <div className="hcc-cb-panel">
        {kind === "return" ? <ReturnBar /> : <ReadOnlyNote />}
        <div className="hcc-note-page">
          <div className="hcc-sb-page hcc-cb-page" aria-hidden><span /><span /></div>
          {kind === "read-only" && (
            <div className="hcc-note-actions">
              <Button variant="secondary" isAriaDisabled title={READ_ONLY_REASON} aria-description={READ_ONLY_REASON}>Customize</Button>
              <PlanFixButton />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
