"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, X } from "@shared/icons";
import s from "./announcement-bar.module.css";

export type Announcement = {
  id: string;
  message: string;
  action?: { label: string; href?: string; onClick?: () => void };

  countdown?: { to: number | string; label?: string };
};

const REDUCED = "(prefers-reduced-motion: reduce)";
const useReducedMotion = () => useSyncExternalStore(
  (fn) => { const m = window.matchMedia(REDUCED); m.addEventListener("change", fn); return () => m.removeEventListener("change", fn); },
  () => window.matchMedia(REDUCED).matches,
  () => false,
);

type Turn = { at: number; from: number | null; dir: "next" | "prev" };

export function AnnouncementBar({ messages, tone = "neutral", interval = 6000, label = "Announcements", onDismiss }: {
  messages: Announcement[];

  tone?: "neutral" | "inverted";

  interval?: number;
  label?: string;

  onDismiss?: (byKeyboard: boolean) => void;
}) {
  const many = messages.length > 1;
  const reduced = useReducedMotion();
  const [turn, setTurn] = useState<Turn>({ at: 0, from: null, dir: "next" });
  const [stopped, setStopped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const at = turn.at % messages.length;
  const now = messages[at];
  const old = turn.from === null ? undefined : messages[turn.from];
  const held = stopped || hovered || focused;
  const go = (dir: Turn["dir"], animate = true) => setTurn((t) => {
    const i = t.at % messages.length;
    return { at: (i + (dir === "next" ? 1 : -1) + messages.length) % messages.length, from: animate ? i : null, dir };
  });
  if (!now) return null;

  return (
    <section
      className={s.bar}
      data-tone={tone}
      aria-label={label}
      aria-roledescription={many ? "carousel" : undefined}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={(e) => { if (e.target.matches(":focus-visible")) setFocused(true); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
    >
      <div className={s.side}>
        {many && (
          <>
            <button type="button" className={s.icon} aria-label="Previous announcement" onClick={(e) => go("prev", e.detail > 0)}><ChevronLeft aria-hidden /></button>
            {!reduced && (
              <button type="button" className={s.icon} aria-label="Pause announcements" aria-pressed={stopped} onClick={() => setStopped((v) => !v)}>
                <svg className={s.ring} viewBox="0 0 24 24" aria-hidden>
                  <circle cx="12" cy="12" r="10.5" />
                  <circle key={turn.at} cx="12" cy="12" r="10.5" pathLength={1} data-clock
                    style={{ animationDuration: `${interval}ms`, animationPlayState: held ? "paused" : "running" }}
                    onAnimationEnd={() => go("next")} />
                </svg>
                {stopped ? <Play aria-hidden /> : <Pause aria-hidden />}
              </button>
            )}
            <button type="button" className={s.icon} aria-label="Next announcement" onClick={(e) => go("next", e.detail > 0)}><ChevronRight aria-hidden /></button>
          </>
        )}
      </div>
      <div className={s.view} aria-live={many ? (held || reduced ? "polite" : "off") : undefined}>
        {old && old !== now && <div key={`old-${turn.at}`} className={s.msg} data-old data-dir={turn.dir} aria-hidden inert><Message a={old} /></div>}
        <div
          key={`${now.id}-${turn.at}`}
          className={s.msg}
          data-dir={old ? turn.dir : undefined}
          {...(many && { role: "group", "aria-roledescription": "slide", "aria-label": `${at + 1} of ${messages.length}` })}
        >
          <Message a={now} />
        </div>
      </div>
      <div className={s.side} data-end>
        {onDismiss && <button type="button" className={s.icon} aria-label="Dismiss announcement" onClick={(e) => onDismiss(e.detail === 0)}><X aria-hidden /></button>}
      </div>
    </section>
  );
}

function Message({ a }: { a: Announcement }) {
  const act = a.action && <><span>{a.action.label}</span><ArrowRight aria-hidden /></>;
  return (
    <>
      <span className={s.text} title={a.message}>{a.message}</span>
      {a.countdown && <Countdown {...a.countdown} />}
      {a.action && (a.action.href
        ? <a className={s.action} href={a.action.href} onClick={a.action.onClick}>{act}</a>
        : <button type="button" className={s.action} onClick={a.action.onClick}>{act}</button>)}
    </>
  );
}

const two = (n: number) => String(n).padStart(2, "0");

function Countdown({ to, label = "Ends in" }: { to: number | string; label?: string }) {
  const end = typeof to === "number" ? to : Date.parse(to);

  const [left, setLeft] = useState<number | null>(null);
  const timer = useRef(0);
  useEffect(() => {
    const tick = () => {
      const ms = end - Date.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms > 0) timer.current = window.setTimeout(tick, (ms % 1000) || 1000);
    };
    tick();
    return () => window.clearTimeout(timer.current);
  }, [end]);
  if (left === 0) return <span className={s.count}>Ended</span>;
  const t = left ?? 0;
  const d = Math.floor(t / 86400), h = Math.floor(t / 3600) % 24, m = Math.floor(t / 60) % 60;
  const spoken = [d && `${d} ${d === 1 ? "day" : "days"}`, h && `${h} ${h === 1 ? "hour" : "hours"}`, `${m} ${m === 1 ? "minute" : "minutes"}`].filter(Boolean).join(" ");
  return (
    <span className={s.count} role="timer" aria-live="off" style={left === null ? { visibility: "hidden" } : undefined}>
      <span className={s.sr}>{label} {spoken}</span>
      <span aria-hidden>{label} <b>{d > 0 && `${d}d `}{two(h)}:{two(m)}:{two(t % 60)}</b></span>
    </span>
  );
}
