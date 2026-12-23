"use client";

import { cloneElement, isValidElement, useEffect, useRef, useState, type ReactElement, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import {
  Backdrop, Drawer as PfDrawer, DrawerActions, DrawerCloseButton, DrawerContent, DrawerHead, DrawerPanelBody,
  DrawerPanelContent, FocusTrap,
} from "@patternfly/react-core";
import { ModalScope } from "@shared/modal";

export type DrawerSize = "sm" | "md" | "lg";
export type DrawerSide = "right" | "left";

export interface DrawerProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;

  trigger?: ReactNode;
  side?: DrawerSide;
  size?: DrawerSize;
  title: ReactNode;
  subtitle?: ReactNode;

  actions?: ReactNode;

  toolbar?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  bodyClassName?: string;
  className?: string;

  closeLabel?: string;

  returnFocusRef?: RefObject<HTMLElement | null>;
}

const SLIDE_MS = 250;

export function Drawer({ open: openProp, onOpenChange, trigger, side = "right", size = "md", title, subtitle, actions, toolbar, children, footer, bodyClassName, className, closeLabel = "Close drawer", returnFocusRef }: DrawerProps) {
  const [own, setOwn] = useState(false);
  const open = openProp ?? own;
  const setOpen = (v: boolean) => { if (openProp === undefined) setOwn(v); onOpenChange?.(v); };

  const [mounted, setMounted] = useState(open);
  const [expanded, setExpanded] = useState(false);
  const before = useRef<HTMLElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const titleId = useRef(`pfk-drawer-${Math.random().toString(36).slice(2, 8)}`).current;

  useEffect(() => {
    if (open) {
      before.current = document.activeElement as HTMLElement | null;
      setMounted(true);
      const f = requestAnimationFrame(() => requestAnimationFrame(() => setExpanded(true)));
      return () => cancelAnimationFrame(f);
    }
    setExpanded(false);
    const t = window.setTimeout(() => {
      refocus.current = true;
      setMounted(false);
    }, SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [open]);

  const refocus = useRef(false);
  useEffect(() => {
    if (mounted || !refocus.current) return;
    refocus.current = false;
    (triggerRef.current ?? returnFocusRef?.current ?? before.current)?.focus?.();
  }, [mounted, returnFocusRef]);

  const opener = isValidElement(trigger)
    ? cloneElement(trigger as ReactElement<{ onClick?: (e: React.MouseEvent) => void; ref?: unknown }>, {
        onClick: (e: React.MouseEvent) => { triggerRef.current = e.currentTarget as HTMLElement; (trigger as ReactElement<{ onClick?: (e: React.MouseEvent) => void }>).props.onClick?.(e); setOpen(true); },
      })
    : trigger;

  const panel = (
    <DrawerPanelContent className={`pfk-drawer-panel pfk-drawer-${size}`}>
      <FocusTrap focusTrapOptions={{ escapeDeactivates: false, allowOutsideClick: true, fallbackFocus: () => document.getElementById(titleId) ?? document.body, returnFocusOnDeactivate: false }} className="pfk-drawer-trap" role="dialog" aria-labelledby={titleId} aria-describedby={subtitle ? `${titleId}-sub` : undefined}>
        <ModalScope />
        <DrawerHead className="pfk-drawer-head">
          <div className="pfk-drawer-titles">
            <h2 id={titleId} className="pfk-drawer-title">{title}</h2>
            {subtitle && <p id={`${titleId}-sub`} className="pfk-drawer-sub">{subtitle}</p>}
          </div>
          <DrawerActions>
            {actions}
            <DrawerCloseButton onClick={() => setOpen(false)} aria-label={closeLabel} />
          </DrawerActions>
        </DrawerHead>
        {toolbar && <div className="pfk-drawer-toolbar">{toolbar}</div>}
        <DrawerPanelBody hasNoPadding className={["pfk-drawer-body", bodyClassName].filter(Boolean).join(" ")}>{children}</DrawerPanelBody>
        {footer && <footer className="pfk-drawer-foot">{footer}</footer>}
      </FocusTrap>
    </DrawerPanelContent>
  );

  return (
    <>
      {opener}
      {mounted && createPortal(
        <Backdrop className={["pfk-drawer-layer", expanded ? "pfk-in" : "", className].filter(Boolean).join(" ")}
          onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } }}>
          <PfDrawer isExpanded={expanded} position={side === "left" ? "start" : "end"} className="pfk-drawer">
            <DrawerContent panelContent={panel} className="pfk-drawer-page" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
              <div className="pfk-drawer-scrim" onClick={() => setOpen(false)} aria-hidden />
            </DrawerContent>
          </PfDrawer>
        </Backdrop>,
        document.body,
      )}
    </>
  );
}
