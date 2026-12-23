"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DUR, EASE, useStill } from "@shared/motion";
import { Button, Divider } from "@patternfly/react-core";
import { TimesIcon } from "@shared/pf/pf-icons";

export type SelectionAction = { label: string; icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>; onClick: () => void; danger?: boolean; disabled?: boolean };

export function SelectionBar({ count, noun = "system", plural, actions = [], children, onClear, variant = "floating", label = "Selection" }: {
  count: number;

  noun?: string;
  plural?: string;
  actions?: SelectionAction[];

  children?: React.ReactNode;
  onClear: () => void;

  variant?: "floating" | "inline";
  label?: string;
}) {
  const still = useStill();
  const last = useRef(count);
  const dir = count >= last.current ? 1 : -1;

  const shown = useRef(count);
  if (count > 0) shown.current = count;
  useEffect(() => { last.current = count; }, [count]);

  const clear = useRef(onClear);
  useEffect(() => { clear.current = onClear; }, [onClear]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {

      if (e.key === "Escape" && !e.defaultPrevented && count > 0) clear.current();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [count]);

  const n = shown.current;
  const word = n === 1 ? noun : plural ?? `${noun}s`;

  const bar = (
    <AnimatePresence initial={false}>
      {count > 0 && (
        <motion.div
          key="bar"
          className="hcc-selbar"
          data-variant={variant}
          data-selection-bar={variant}
          role="toolbar"
          aria-label={label}
          initial={still ? false : { opacity: 0, y: variant === "floating" ? 12 : 4 }}
          animate={{ opacity: 1, y: 0, transition: { duration: still ? 0 : DUR.standard, ease: EASE.enter } }}
          exit={{ opacity: 0, y: still ? 0 : variant === "floating" ? 8 : 0, transition: { duration: still ? 0 : DUR.exit, ease: EASE.exit } }}
        >
          <p className="hcc-selbar-count" aria-hidden>
            <span className="hcc-selbar-roll">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={n}
                  className="pf-v6-u-display-inline-block"
                  initial={still ? false : { opacity: 0, y: dir * 8 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: still ? 0 : DUR.fast, ease: EASE.enter } }}
                  exit={{ opacity: 0, y: still ? 0 : dir * -8, transition: { duration: still ? 0 : DUR.instant, ease: EASE.exit } }}
                >
                  {n.toLocaleString()}
                </motion.span>
              </AnimatePresence>
            </span>
            <span>{word} selected</span>
          </p>
          {(actions.length > 0 || children) && <Divider orientation={{ default: "vertical" }} className="hcc-selbar-rule" />}
          <div className="hcc-selbar-actions">
            {actions.map((a) => {
              const Icon = a.icon;
              return (
                <Button key={a.label} variant="plain" className="hcc-selbar-action" data-danger={a.danger || undefined} isDisabled={a.disabled} onClick={a.onClick}
                  icon={Icon ? <Icon aria-hidden /> : undefined}>
                  {a.label}
                </Button>
              );
            })}
            {children}
          </div>
          <Button variant="plain" className="hcc-selbar-clear" onClick={onClear} aria-label="Clear selection" title="Clear selection (Esc)" icon={<TimesIcon />} />
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="hcc-selbar-root" data-variant={variant}>
      {bar}
      <span role="status" className="pf-v6-screen-reader">{count > 0 ? `${count.toLocaleString()} ${count === 1 ? noun : plural ?? `${noun}s`} selected` : "Selection cleared"}</span>
    </div>
  );
}
