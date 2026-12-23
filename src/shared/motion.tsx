"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";

export const DUR = { instant: 0.1, exit: 0.14, fast: 0.15, standard: 0.2, move: 0.3, considered: 0.36 } as const;

export const EASE = { standard: [0.22, 1, 0.36, 1], enter: [0.16, 1, 0.3, 1], exit: [0.7, 0, 0.84, 0] } as const;

let last: "none" | "pointer" | "key" = "none";
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", () => { last = "pointer"; }, true);
  window.addEventListener("keydown", () => { last = "key"; }, true);
}

export function useStill() {
  const reduced = useReducedMotion();
  return !!reduced || last !== "pointer";
}

export function quietFocus(e: React.FocusEvent) {
  if (last === "pointer") e.preventDefault();
}

export function useOpenedStill(open: boolean) {
  const still = useStill();
  const [was, setWas] = useState({ open, still });
  if (was.open !== open) setWas({ open, still: open ? still : was.still });
  return was.still;
}

export function useLinger(open: boolean, seconds: number = DUR.exit) {
  const still = useStill();
  const opened = useOpenedStill(open);
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  if (!open && shown && still) setShown(false);
  useEffect(() => {
    if (open || !shown) return;
    const t = window.setTimeout(() => setShown(false), seconds * 1000);
    return () => window.clearTimeout(t);
  }, [open, shown, seconds]);
  return { shown: open || shown, closing: !open && shown, still: opened };
}

type FlowState = { on?: string; still: boolean; settled: React.RefObject<boolean> };
const FlowContext = createContext<FlowState | null>(null);

export function Flow({ on, quiet = false, children }: { on?: string; quiet?: boolean; children: React.ReactNode }) {
  const still = useStill() || quiet;
  const settled = useRef(false);
  useLayoutEffect(() => { settled.current = true; }, []);
  return <FlowContext.Provider value={{ on, still, settled }}>{children}</FlowContext.Provider>;
}

export function FlowItem(props: HTMLMotionProps<"li">) {
  const flow = useContext(FlowContext);
  const still = flow?.still ?? true;

  const [arrives] = useState(() => !!flow?.settled.current && !still);
  return (
    <motion.li
      layout={flow?.on === undefined ? false : "position"}
      layoutDependency={flow?.on}
      initial={arrives ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ layout: { duration: still ? 0 : DUR.move, ease: EASE.standard }, opacity: { duration: still ? 0 : DUR.standard, ease: EASE.standard } }}
      {...props}
    />
  );
}

export function FlowSection(props: HTMLMotionProps<"section">) {
  const flow = useContext(FlowContext);
  return (
    <motion.section
      layout={flow?.on === undefined ? false : "position"}
      layoutDependency={flow?.on}
      transition={{ layout: { duration: flow?.still ?? true ? 0 : DUR.move, ease: EASE.standard } }}
      {...props}
    />
  );
}
