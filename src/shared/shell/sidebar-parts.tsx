"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { NavItem } from "@patternfly/react-core";
import { AnsibleLogo } from "@a/components/logos/ansible";
import { OpenshiftLogo } from "@a/components/logos/openshift";
import { RedhatLogo } from "@a/components/logos/redhat";
import type { IconName } from "@a/data/types";
import * as I from "@shared/icons";
import { SIDEBAR_WIDTH } from "./state";
import type { Signal } from "./sidebar-data";

const ICONS: Partial<Record<IconName, I.IconType>> = {
  server: I.Server, cube: I.Box, flash: I.Zap, shield: I.Shield, stats: I.ChartColumn, key: I.KeyRound, settings: I.Settings,
  packages: I.Package, wallet: I.Wallet, code: I.Code, antenna: I.Radio, database: I.Database, cpu: I.Cpu, home: I.House,
  grid: I.LayoutGrid, activity: I.Activity, page: I.FileText, tools: I.Wrench, group: I.Users, network: I.Network, book: I.BookOpen,
  journal: I.NotebookText, calendar: I.Calendar, bell: I.Bell, rocket: I.Rocket,
};
export function DataIcon({ name }: { name?: IconName }) {
  const C = (name && ICONS[name]) || I.FileText;
  return <C width="1em" height="1em" className="pf-v6-svg" aria-hidden />;
}

const MARKS: Record<string, React.ComponentType<{ className?: string; title?: string }>> = { rhel: RedhatLogo, openshift: OpenshiftLogo, ansible: AnsibleLogo };
export function ServiceIcon({ id, icon }: { id: string; icon?: IconName }) {
  const M = MARKS[id];
  return M ? <M title="" className="pf-v6-svg hcc-svc-mark" /> : <DataIcon name={icon} />;
}

export function Dot({ s }: { s?: Signal }) {
  if (!s) return null;
  return <span role="img" aria-label={s.label} title={s.label} className="hcc-sb-dot" data-sev={s.sev} />;
}

export function NewDot({ n }: { n: number }) {
  return <span role="img" aria-label={`${n} new`} title={`${n} new since you looked`} className="hcc-sb-dot" />;
}

export function RowText({ label, children }: { label: string; children?: React.ReactNode }) {
  return <span className="hcc-sb-row"><span className="hcc-sb-label">{label}</span>{children}</span>;
}

export function Row({ href, label, icon, current, rail, end, className, onNavigate, describe, rowKey }: {
  href: string; label: string; icon?: React.ReactNode; current?: boolean; rail?: boolean; end?: React.ReactNode; className?: string;
  onNavigate?: () => void; describe?: string; rowKey?: string;
}) {
  return (
    <NavItem isActive={current} className={className}>
      <Link href={href} data-row={rowKey ?? href} title={rail ? label : undefined} aria-label={rail ? label : undefined} aria-description={describe} onClick={onNavigate}>
        {icon && <span className="pf-v6-c-nav__link-icon">{icon}</span>}
        <span className="pf-v6-c-nav__link-text"><RowText label={label}>{end}</RowText></span>
      </Link>
    </NavItem>
  );
}

export function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  const id = useId();
  return (
    <section className="pf-v6-c-nav__section hcc-sb-section" aria-labelledby={id}>
      <div className="pf-v6-c-nav__section-title hcc-sb-section-title"><h2 id={id} className="hcc-sb-section-name">{title}</h2>{action}</div>
      <ul className="pf-v6-c-nav__list" role="list">{children}</ul>
    </section>
  );
}

export function Edge({ width, onWidth, onFold }: { width: number; onWidth: (w: number, commit: boolean) => void; onFold: () => void }) {
  const drag = useRef<{ x: number; w: number; moved: boolean } | null>(null);
  const [active, setActive] = useState(false);
  const fold = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(fold.current), []);
  const clamp = (w: number) => Math.max(SIDEBAR_WIDTH.min, Math.min(SIDEBAR_WIDTH.max, Math.round(w)));
  return (
    <div
      role="separator" aria-orientation="vertical" aria-label="Resize sidebar" aria-valuemin={SIDEBAR_WIDTH.min} aria-valuemax={SIDEBAR_WIDTH.max} aria-valuenow={width}
      aria-description="Arrow keys resize, Enter folds the sidebar" tabIndex={0}
      title="Drag to resize · click to fold · double-click to reset"
      className="hcc-sb-edge" data-active={active || undefined}
      onPointerDown={(e) => { if (e.button !== 0) return; drag.current = { x: e.clientX, w: width, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        if (Math.abs(e.clientX - d.x) > 3 && !d.moved) { d.moved = true; setActive(true); document.documentElement.dataset.hccResizing = "true"; }
        if (d.moved) onWidth(clamp(d.w + e.clientX - d.x), false);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        setActive(false);
        delete document.documentElement.dataset.hccResizing;
        if (!d) return;

        if (!d.moved) { window.clearTimeout(fold.current); if (e.detail < 2) fold.current = window.setTimeout(onFold, 260); return; }
        onWidth(clamp(d.w + e.clientX - d.x), true);
      }}
      onPointerCancel={() => { drag.current = null; setActive(false); delete document.documentElement.dataset.hccResizing; }}
      onDoubleClick={() => { window.clearTimeout(fold.current); onWidth(SIDEBAR_WIDTH.default, true); }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 48 : 16;
        if (e.key === "ArrowLeft") onWidth(clamp(width - step), true);
        else if (e.key === "ArrowRight") onWidth(clamp(width + step), true);
        else if (e.key === "Home") onWidth(SIDEBAR_WIDTH.min, true);
        else if (e.key === "End") onWidth(SIDEBAR_WIDTH.max, true);
        else if (e.key === "Enter" || e.key === " ") onFold();
        else return;
        e.preventDefault();
      }}
    />
  );
}
