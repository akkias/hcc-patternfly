"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button, Popover } from "@patternfly/react-core";
import { toast } from "@a/data/os-store";
import { ArrowRightIcon, ListUlIcon, PlusIcon, ClusterIcon, ServerIcon, RhUiThumbtackFillIcon as ThumbtackFillIcon } from "@shared/pf/pf-icons";
import { shell, type Pin } from "./state";
import { pinPreview, type PinPreviewData, type Signal } from "./sidebar-data";
import { Dot, NewDot, Section } from "./sidebar-parts";
import type { LiveState } from "@a/data/stores";

const TOP = 5;
const kindIcon = (pin: Pin) => (pin.kind === "Cluster" ? <ClusterIcon /> : pin.kind === "System" ? <ServerIcon /> : <ListUlIcon />);

function Preview({ data, href, onGo }: { data: PinPreviewData; href: string; onGo: () => void }) {
  return (
    <div className="hcc-pin-peek">
      <div className="hcc-pin-peek-head">
        <div>
          <strong>{data.title}</strong>
          <span>{data.meta}</span>
        </div>
      </div>
      {data.rows && data.rows.length > 0 && (
        <ul className="hcc-pin-peek-rows">
          {data.rows.map((r) => <li key={r.label}><Dot s={r.sev ? { sev: r.sev, label: r.sev } : undefined} /><span>{r.label}{r.note && <small>{r.note}</small>}</span></li>)}
        </ul>
      )}
      {data.health && (
        <ul className="hcc-pin-peek-rows">
          <li><Dot s={data.health.sev ? { sev: data.health.sev, label: data.health.label } : undefined} /><span><strong>{data.health.label}</strong></span></li>
          {data.health.lines.map((l) => <li key={l}><span>{l}</span></li>)}
        </ul>
      )}
      {data.more && <p className="hcc-pin-peek-more">and {data.more.count} more {data.more.noun}</p>}
      <Button variant="secondary" size="sm" icon={<ArrowRightIcon />} iconPosition="end" component={(p: object) => <Link {...p} href={href} onClick={onGo} />}>{data.action}</Button>
    </div>
  );
}

function PinRow({ pin, pins, index, count, current, rail, live, signal, fresh, onOpen, dragging, setDragging }: {
  pin: Pin; pins: Pin[]; index: number; count: number; current: boolean; rail: boolean; live: LiveState; signal?: Signal;

  fresh?: number; onOpen: (href: string) => void;
  dragging: string | null; setDragging: (href: string | null) => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const [over, setOver] = useState(false);
  const [peek, setPeek] = useState(false);
  const unpin = () => {
    shell.togglePin(pin);
    toast({ title: `Unpinned ${pin.label}`, action: { label: "Undo", run: () => { shell.togglePin(pin); shell.movePin(count - 1, index); } } });
  };
  const move = (by: -1 | 1) => {
    const to = index + by;
    if (to < 0 || to >= count) return;
    shell.movePin(index, to);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-row="pin:${CSS.escape(pin.href)}"]`)?.focus());
  };
  return (
    <li ref={ref} className="pf-v6-c-nav__item hcc-sb-pin" draggable={!rail}
      data-dragging={dragging === pin.href || undefined} data-over={(over && dragging && dragging !== pin.href) || undefined}
      onDragStart={(e) => { setPeek(false); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", pin.href); setDragging(pin.href); }}
      onDragEnd={() => { setDragging(null); setOver(false); }}
      onDragOver={(e) => { if (dragging) { e.preventDefault(); setOver(true); } }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault(); setOver(false);
        const from = e.dataTransfer.getData("text/plain");
        const fi = pins.findIndex((p) => p.href === from);
        if (fi >= 0 && from !== pin.href) shell.movePin(fi, index);
      }}>
      <Link href={pin.href} data-row={`pin:${pin.href}`} className={`pf-v6-c-nav__link${current ? " pf-m-current" : ""}`} aria-current={current ? "page" : undefined}
        title={rail ? pin.label : undefined} aria-label={rail ? pin.label : undefined}
        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Delete"
        aria-description={[pin.kind, signal?.label, fresh ? `${fresh} new since you looked` : "", "Alt and the arrow keys move it, Delete unpins it"].filter(Boolean).join(". ")}
        onFocus={(e) => { if (!rail && e.currentTarget.matches(":focus-visible")) setPeek(true); }}
        onBlur={() => setPeek(false)}
        onClick={() => { setPeek(false); onOpen(pin.href); }}
        onKeyDown={(e) => {
          if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); e.stopPropagation(); move(e.key === "ArrowUp" ? -1 : 1); }
          else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); e.stopPropagation(); unpin(); }
          else if (e.key === "Escape" && peek) { e.stopPropagation(); setPeek(false); }
        }}>
        <span className="pf-v6-c-nav__link-icon">{kindIcon(pin)}</span>
        <span className="pf-v6-c-nav__link-text"><span className="hcc-sb-row"><span className="hcc-sb-label">{pin.label}</span>{signal ? <Dot s={signal} /> : fresh ? <NewDot n={fresh} /> : null}</span></span>
      </Link>
      <Button variant="plain" size="sm" className="hcc-sb-act" icon={<ThumbtackFillIcon />} aria-label={`Unpin ${pin.label}`} data-row={`unpin:${pin.href}`} onClick={unpin} />
      {!rail && !dragging && (
        <Popover triggerRef={ref} triggerAction="hover" isVisible={peek} shouldOpen={() => setPeek(true)} shouldClose={() => setPeek(false)}
          position="right-start" flipBehavior={["right-start", "right-end", "left-start"]} appendTo={() => document.body} showClose={false} hasAutoWidth
          className="hcc-pin-popover" aria-label={`${pin.label} preview`}
          bodyContent={<Preview data={pinPreview(pin, live)} href={pin.href} onGo={() => setPeek(false)} />} />
      )}
    </li>
  );
}

export function PinnedSection({ pins, pathname, rail, live, readOnly, watch, onOpen, anyCurrent, onPinHere, herePinned, canPinHere }: {
  pins: Pin[]; pathname: string; rail: boolean; live: LiveState; readOnly: boolean;

  watch: (pin: Pin) => { signal?: Signal; fresh?: number }; onOpen: (href: string) => void;

  anyCurrent: boolean;
  onPinHere: () => void; herePinned: boolean; canPinHere: boolean;
}) {
  const [all, setAll] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const shown = all ? pins : pins.slice(0, TOP);
  const addOff = !herePinned && (readOnly || !canPinHere);
  const addLabel = herePinned ? "Unpin this page" : readOnly ? "This workspace is read-only, so it takes no new pins" : !canPinHere ? "This page can't be pinned" : "Pin this page";
  return (
    <Section
      title="Pinned"
      action={
        <Button variant="plain" size="sm" className="hcc-sb-add" icon={herePinned ? <ThumbtackFillIcon /> : <PlusIcon />} aria-label={addLabel} title={addLabel}
          aria-pressed={herePinned} isAriaDisabled={addOff} onClick={addOff ? undefined : onPinHere} />
      }
    >
      {pins.length === 0 && <li className="hcc-sb-empty">Pin a page, saved view or record from its title bar, and watch it here.</li>}
      {shown.map((p) => {
        const here = p.href.split(/[?#]/)[0] === pathname;
        const w = watch(p);
        return (
          <PinRow key={p.href} pin={p} pins={pins} index={pins.indexOf(p)} count={pins.length} current={here && !anyCurrent} rail={rail} live={live}
            signal={w.signal} fresh={w.fresh} onOpen={onOpen} dragging={dragging} setDragging={setDragging} />
        );
      })}
      {pins.length > TOP && !rail && (
        <li className="pf-v6-c-nav__item">
          <button type="button" className="pf-v6-c-nav__link hcc-sb-more" data-row="pins:more" aria-expanded={all} onClick={() => setAll(!all)}>
            <span className="pf-v6-c-nav__link-text">{all ? "Show fewer" : `Show all ${pins.length}`}</span>
          </button>
        </li>
      )}
    </Section>
  );
}
