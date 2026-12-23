"use client";

import "./sidebar-next.css";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight } from "@shared/icons";
import type { NextPin } from "./SidebarNext";

type PeekAt = { top: number; left: number; pin: NextPin; out?: boolean };

export function usePinPeek() {
  const [at, setAt] = useState<PeekAt | null>(null);
  const timer = useRef(0);
  const clear = () => window.clearTimeout(timer.current);

  const show = (el: HTMLElement, pin: NextPin, wait = 450) => {
    clear();
    const r = el.getBoundingClientRect();
    const aside = el.closest("aside")?.getBoundingClientRect();
    const open = () => setAt({ top: r.top, left: (aside?.right ?? r.right) + 8, pin });
    if (at) open(); else timer.current = window.setTimeout(open, wait);
  };

  const hide = () => {
    clear();
    timer.current = window.setTimeout(() => {
      setAt((a) => (a ? { ...a, out: true } : a));
      timer.current = window.setTimeout(() => setAt(null), 150);
    }, 180);
  };
  useEffect(() => clear, []);
  return { at, show, hide, keep: clear, close: () => { clear(); setAt(null); } };
}

export function PinPeek({ at, onKeep, onLeave, onGo }: { at: PeekAt; onKeep: () => void; onLeave: () => void; onGo: (href: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(at.top);
  useLayoutEffect(() => {
    const h = ref.current?.offsetHeight ?? 0;
    setTop(Math.max(8, Math.min(at.top - 8, window.innerHeight - h - 8)));
  }, [at]);
  const { pin } = at;
  const pv = pin.preview;
  return createPortal(
    <div ref={ref} className="cs-menu sn-peek" data-state={at.out ? "closed" : undefined} inert={at.out || undefined} role="dialog" aria-label={`Preview: ${pin.label}`} style={{ top, left: at.left }} onPointerEnter={onKeep} onPointerLeave={onLeave}>
      <div className="sn-peek-head">
        <span className="sn-pin-icon" data-hue={pin.hue}>{pin.icon}</span>
        <span className="sn-peek-title">{pin.label}</span>
      </div>
      <p className="sn-peek-meta">
        {[pin.kind, pin.note].filter(Boolean).join(" · ")}
        {pin.fresh ? <span className="sn-peek-new"><span className="sn-new" aria-hidden />{pin.fresh} new since you looked</span> : null}
      </p>
      {pv?.health && (
        <div className="sn-peek-health">
          <p className="sn-peek-state" data-sev={pv.health.sev}>{pv.health.sev && <span className="sn-dot" data-sev={pv.health.sev} aria-hidden />}{pv.health.label}</p>
          {pv.health.lines.map((l) => <p key={l} className="sn-peek-line">{l}</p>)}
        </div>
      )}
      {pv?.rows && (
        pv.rows.length ? (
          <ul className="sn-peek-rows">
            {pv.rows.map((r, i) => (
              <li key={i}>
                {r.sev && r.sev !== "low" ? <span className="sn-dot" data-sev={r.sev} role="img" aria-label={r.sev} /> : <span className="sn-dot-off" aria-hidden />}
                <span className="sn-peek-row"><span>{r.label}</span>{r.note && <small>{r.note}</small>}</span>
              </li>
            ))}
          </ul>
        ) : <p className="sn-peek-line">Nothing here right now.</p>
      )}
      {pv?.more ? <p className="sn-peek-line">and {pv.more} more {pv.noun ? `${pv.noun}s` : ""}</p> : null}
      {pv?.action && (
        <Link href={pv.action.href} className="sn-peek-go" onClick={() => onGo(pv.action.href)}>
          {pv.action.label}<ArrowRight />
        </Link>
      )}
    </div>,
    document.body,
  );
}
