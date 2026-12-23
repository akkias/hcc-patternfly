"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export const ms = (v: string, fallback: number) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? (/\ds\s*$/.test(v.trim()) && !/ms\s*$/.test(v.trim()) ? n * 1000 : n) : fallback;
};

export const GLIDE = { type: "spring", duration: 0.4, bounce: 0.15 } as const;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Collapse({ open, children, className }: { open: boolean; children: React.ReactNode; className?: string }) {
  const [state, setState] = useState<"open" | "moving" | "closed">(open ? "open" : "closed");
  const [was, setWas] = useState(open);
  if (was !== open) { setWas(open); setState("moving"); }

  const last = useRef<React.ReactNode>(children);
  useEffect(() => { if (open) last.current = children; });
  useEffect(() => {
    if (state !== "moving") return;
    const id = window.setTimeout(() => setState(open ? "open" : "closed"), 260);
    return () => window.clearTimeout(id);
  }, [state, open]);
  return (
    <div className={`t-acc-panel ${className ?? ""}`} data-open={open} data-settled={open && state === "open"} inert={!open}>
      <div className="t-acc-panel-inner">{open ? children : state === "closed" ? null : last.current}</div>
    </div>
  );
}

export function TabsPill({ className, line = false }: { className?: string; line?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useIsoLayoutEffect(() => {
    const pill = ref.current;
    const bar = pill?.parentElement;
    if (!pill || !bar) return;
    const place = (animate: boolean) => {
      const tab = bar.querySelector<HTMLElement>(':scope > :is([aria-checked="true"], [aria-selected="true"], [aria-pressed="true"], [aria-current="true"])');
      if (!tab || !tab.offsetWidth) { pill.dataset.ready = "false"; return; }
      const snap = !animate || pill.dataset.ready !== "true";
      if (snap) pill.style.transition = "none";
      const h = line ? 2 : tab.offsetHeight;
      pill.style.width = `${tab.offsetWidth}px`;
      pill.style.height = `${h}px`;
      pill.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop + (line ? tab.offsetHeight - h : 0)}px)`;
      pill.dataset.ready = "true";
      if (snap) { void pill.offsetWidth; pill.style.transition = ""; }
    };
    place(false);
    const mo = new MutationObserver(() => place(true));
    mo.observe(bar, { subtree: true, attributes: true, attributeFilter: ["aria-checked", "aria-selected", "aria-pressed", "aria-current"] });
    const ro = new ResizeObserver(() => { if (!pill.getAnimations().length) place(false); });
    ro.observe(bar);
    for (const c of bar.children) if (c !== pill) ro.observe(c);
    return () => { mo.disconnect(); ro.disconnect(); };
  }, [line]);
  return <span ref={ref} aria-hidden className={`t-tabs-pill ${className ?? ""}`} />;
}

export function IconSwap({ on, a, b }: { on: boolean; a: React.ReactNode; b: React.ReactNode }) {
  return (
    <span className="t-icon-swap" data-state={on ? "b" : "a"} aria-hidden>
      <span className="t-icon" data-icon="a">{a}</span>
      <span className="t-icon" data-icon="b">{b}</span>
    </span>
  );
}

export function useRise(n: number) {
  const [s, set] = useState({ n, k: 0 });
  if (n !== s.n) set({ n, k: n > s.n ? s.k + 1 : s.k });
  return s.k;
}

export const Shimmer = ({ children }: { children: string }) => <span className="t-shimmer" data-text={children}>{children}</span>;

export function TextSwap({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (text === shown) return;
    ref.current?.classList.add("is-exit");
    const id = window.setTimeout(() => setShown(text), 150);
    return () => window.clearTimeout(id);
  }, [text, shown]);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el?.classList.contains("is-exit")) return;
    el.classList.replace("is-exit", "is-enter-start");
    void el.offsetHeight;
    el.classList.remove("is-enter-start");
  }, [shown]);
  return <span ref={ref} className="t-text-swap">{shown}</span>;
}

export function PageArrive({ path, className, children }: { path: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const css = getComputedStyle(document.documentElement);
    el.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], {
      duration: ms(css.getPropertyValue("--page-slide-dur"), 250),
      easing: css.getPropertyValue("--page-slide-ease").trim() || "ease-out",
    });
  }, [path]);
  return <div ref={ref} className={className}>{children}</div>;
}

export function useLeaving<T extends { id: string }>(rows: T[]) {
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const [gone, setGone] = useState<{ row: T; index: number }[]>([]);
  const mark = useCallback((id: string) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const index = rowsRef.current.findIndex((r) => r.id === id);
    if (index < 0) return;
    const row = rowsRef.current[index];
    setGone((g) => [...g.filter((x) => x.row.id !== id), { row, index }]);
    window.setTimeout(() => setGone((g) => g.filter((x) => x.row.id !== id)), 400);
  }, []);
  const live = new Set(rows.map((r) => r.id));
  const list: { row: T; leaving: boolean }[] = rows.map((row) => ({ row, leaving: false }));
  gone.filter((x) => !live.has(x.row.id)).sort((x, y) => x.index - y.index)
    .forEach((x) => list.splice(Math.min(x.index, list.length), 0, { row: x.row, leaving: true }));
  return { list, mark };
}

export const exitRef = (el: HTMLElement | null) => {
  if (!el || el.dataset.leaving === "run") return;
  el.dataset.leaving = "run";
  const css = getComputedStyle(document.documentElement);
  el.style.overflow = "hidden";
  el.animate([{ height: `${el.offsetHeight}px`, opacity: 1 }, { height: "0px", opacity: 0, borderBottomWidth: "0px" }], {
    duration: ms(css.getPropertyValue("--page-slide-dur"), 250),
    easing: css.getPropertyValue("--page-slide-ease").trim() || "ease-out",
    fill: "forwards",
  });
};
