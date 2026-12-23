"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { usePathname } from "next/navigation";
import { Button, Panel, PanelHeader, PanelMain, PanelMainBody } from "@patternfly/react-core";
import RhUiAiExperienceIcon from "@patternfly/react-icons/dist/esm/icons/rh-ui-ai-experience-icon";
import { toast, useNow, usePeek } from "@a/data/os-store";
import { SERVICE_BY_ID } from "@a/data/seed/services";
import { resolveLens, type Lens } from "@a/lib/lens";
import { HealthIcon, SeverityIcon } from "@a/components/app/status";
import { ServiceLogo } from "@a/components/app/service-logo";
import { runDurationMs, tasks, useLiveFindings } from "@shared/remediation/runs";
import { FINDINGS } from "@a/data/seed/records";
import { Lbl } from "@shared/pf/Lbl";
import { ExternalLinkAltIcon, MagicIcon, RhUiThumbtackFillIcon as ThumbtackFillIcon, RhUiThumbtackIcon as ThumbtackIcon, TimesIcon } from "@shared/pf/pf-icons";
import { resolve } from "./model";
import { shell, useShell } from "./state";

const SEV: Record<string, string> = { critical: "Critical", important: "Important", moderate: "Moderate", low: "Low" };

function PeekBody({ lens, onDrill }: { lens: Lens; onDrill: (key: string) => void }) {
  return (
    <>
      {lens.facts.length > 0 && <dl className="hcc-ibx-facts">{lens.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      {lens.sections.map((x) => {
        const svc = SERVICE_BY_ID[x.service];
        return (
          <section key={x.title} aria-label={x.title} className="hcc-peek-sec">
            <h3 className="hcc-ibx-lens-head">{svc && <ServiceLogo service={svc} className="hcc-ibx-logo" />}{x.title}<span className="hcc-ibx-lens-count">{x.total}</span></h3>
            {x.total === 0 ? <p className="hcc-peek-empty">{x.empty}</p> : (
              <ul className="hcc-ibx-lens-rows">
                {x.rows.map((r) => {
                  const inner = (
                    <>
                      {r.severity && <SeverityIcon severity={r.severity} className="hcc-ibx-ico" />}
                      {r.health && <HealthIcon health={r.health} className="hcc-ibx-ico" />}
                      <span className="hcc-ibx-trunc" data-mono={r.mono || undefined}>{r.label}</span>
                      {r.meta && <span className="hcc-ibx-meta">{r.meta}</span>}
                    </>
                  );
                  return (
                    <li key={r.href + r.label}>
                      {r.entity
                        ? <button type="button" className="hcc-ibx-lens-row hcc-peek-drill" title={r.label} onClick={() => onDrill(r.entity!)}>{inner}</button>
                        : <Link href={r.href} className="hcc-ibx-lens-row" title={r.label}>{inner}</Link>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </>
  );
}

function Peek() {
  const peek = usePeek();
  const { ws } = resolve(usePathname());
  const now = useNow();
  const findings = useLiveFindings(FINDINGS);
  const key = peek.current;
  const lens = useMemo(() => (key ? resolveLens(ws, key, now, findings) : null), [ws, key, now, findings]);
  const { pins } = useShell();
  const pinned = !!lens && pins.some((p) => p.href === lens.href);
  const opener = useRef<HTMLElement | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const open = !!key;
  const close = peek.close;

  useEffect(() => {
    if (!open) return;
    const el = document.activeElement;
    if (el instanceof HTMLElement && el !== document.body && !box.current?.contains(el)) opener.current = el;
    box.current?.querySelector<HTMLElement>(".hcc-peek-close")?.focus();
    return () => { if (opener.current?.isConnected) opener.current.focus(); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector(".pf-v6-c-menu, .pf-v6-c-modal-box")) close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;
  const planFix = () => {
    if (!lens?.remediable) return;
    tasks.start({ ws, title: lens.remediable.title, findingId: lens.remediable.findingId, hosts: Array.from({ length: Math.max(1, lens.remediable.systems) }, (_, i) => `host-${i + 1}`), durationMs: runDurationMs(lens.remediable.systems) });
    toast({ title: "Plan applied. The run has started", body: lens.remediable.title });
  };
  return (
    <Panel ref={box} variant="raised" isScrollable className="hcc-peek-panel" role="dialog" aria-modal="false" aria-label={lens ? `${lens.kindLabel}: ${lens.title}` : "Nothing to show"}>
      <PanelHeader className="hcc-peek-head">
        <Button variant="plain" size="sm" className="hcc-peek-close hcc-iconbtn" aria-label="Close" icon={<TimesIcon />} onClick={close} />
        {!lens ? (
          <>
            <h2 className="hcc-peek-name">Nothing to show</h2>
            <p className="hcc-peek-sum">This record is not in the current workspace. It may have been removed, or the link came from another workspace.</p>
          </>
        ) : (
          <>
            <div className="hcc-peek-kindrow">
              <span className="hcc-peek-kindlabel">{lens.kindLabel}</span>
              {lens.severity && <Lbl tone={lens.severity} icon={<SeverityIcon severity={lens.severity} />}>{SEV[lens.severity] ?? lens.severity}</Lbl>}
              {lens.health && <HealthIcon health={lens.health} className="hcc-ibx-ico" />}
            </div>
            <h2 className="hcc-peek-name" data-mono={lens.mono || undefined}>{lens.title}</h2>
            {lens.summary && <p className="hcc-peek-sum">{lens.summary}</p>}
            <div className="hcc-peek-acts">
              <Button size="sm" variant="primary" component={Link as unknown as "a"} {...({ href: lens.href } as object)} icon={<ExternalLinkAltIcon />} iconPosition="end">Open page</Button>
              {lens.remediable && <Button size="sm" variant="primary" icon={<MagicIcon />} onClick={planFix}>Plan fix</Button>}
              <Button size="sm" variant="tertiary" className="ai-act" icon={<RhUiAiExperienceIcon />} onClick={() => shell.setAsk(true)}>Ask</Button>
              <Button size="sm" variant="tertiary" className="hcc-iconbtn" aria-pressed={pinned} aria-label={pinned ? `Unpin ${lens.title}` : `Pin ${lens.title}`}
                icon={pinned ? <ThumbtackFillIcon /> : <ThumbtackIcon />}
                onClick={() => { shell.togglePin({ href: lens.href, label: lens.title, kind: lens.kindLabel }); toast({ title: pinned ? "Unpinned" : "Pinned to the sidebar", body: lens.title }); }} />
            </div>
          </>
        )}
      </PanelHeader>
      {lens && <PanelMain className="hcc-peek-main"><PanelMainBody><PeekBody lens={lens} onDrill={peek.open} /></PanelMainBody></PanelMain>}
    </Panel>
  );
}

export function PeekPanel() {
  return <Suspense fallback={null}><Peek /></Suspense>;
}
