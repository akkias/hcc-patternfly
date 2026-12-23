"use client";

import { useLayoutEffect, useRef } from "react";

const holds = new WeakMap<Element, number>();

const SKIP = "script, style, link, template, [aria-live], [data-toasts], [data-sonner-toaster], [data-modal-keep]";

function hold(el: Element) {
  const n = holds.get(el) ?? 0;
  if (n === 0) {
    if (el.hasAttribute("inert")) return false;
    el.setAttribute("inert", "");
    el.setAttribute("data-modal-inert", "");
  }
  holds.set(el, n + 1);
  return true;
}
function release(el: Element) {
  const n = (holds.get(el) ?? 1) - 1;
  if (n > 0) { holds.set(el, n); return; }
  holds.delete(el);
  el.removeAttribute("inert");
  el.removeAttribute("data-modal-inert");
}

export function modalize(node: Element, active = true): () => void {
  if (!active) return () => {};
  const dialog = node.closest('[role="dialog"], [role="alertdialog"], dialog') ?? node;
  const hadModal = dialog.getAttribute("aria-modal");
  dialog.setAttribute("aria-modal", "true");
  const held: Element[] = [];

  for (let el: Element | null = dialog; el && el !== document.body; el = el.parentElement) {
    const parent: Element | null = el.parentElement;
    if (!parent) break;
    for (const sib of Array.from(parent.children)) {
      if (sib === el || sib.matches(SKIP)) continue;
      if (hold(sib)) held.push(sib);
    }
  }
  return () => {
    held.forEach(release);
    if (hadModal == null) dialog.removeAttribute("aria-modal"); else dialog.setAttribute("aria-modal", hadModal);
  };
}

export function useModalScope(ref: React.RefObject<Element | null>, active: boolean) {
  useLayoutEffect(() => {
    if (!active || !ref.current) return;
    return modalize(ref.current);
  }, [ref, active]);
}

export function ModalScope() {
  const ref = useRef<HTMLSpanElement>(null);
  useModalScope(ref, true);
  return <span ref={ref} hidden data-modal-scope />;
}
