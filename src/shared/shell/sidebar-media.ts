"use client";

import { useSyncExternalStore } from "react";

export type Band = "phone" | "mid" | "wide";
const Q = { phone: "(max-width: 47.9375rem)", wide: "(min-width: 75rem)" };

function subscribeMedia(cb: () => void) {
  const m = [window.matchMedia(Q.phone), window.matchMedia(Q.wide)];
  m.forEach((q) => q.addEventListener("change", cb));
  return () => m.forEach((q) => q.removeEventListener("change", cb));
}
const band = (): Band => (window.matchMedia(Q.phone).matches ? "phone" : window.matchMedia(Q.wide).matches ? "wide" : "mid");

export function useBand(): Band {
  return useSyncExternalStore(subscribeMedia, band, () => "wide");
}

function subscribeShell(cb: () => void) {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-shell"] });
  return () => o.disconnect();
}

export function useLayoutId() {
  return useSyncExternalStore(subscribeShell, () => document.documentElement.getAttribute("data-shell") ?? "sidebar", () => "sidebar");
}
