"use client";

export type ShellEvent = "command-center" | "shortcuts" | "preferences";
type Detail = { query?: string; section?: string };

const NAME = "hcc-shell";
export function openShell(event: ShellEvent, detail: Detail = {}) {
  window.dispatchEvent(new CustomEvent(NAME, { detail: { event, ...detail } }));
}
export function onShell(handler: (event: ShellEvent, detail: Detail) => void) {
  const l = (e: Event) => { const d = (e as CustomEvent).detail; handler(d.event, d); };
  window.addEventListener(NAME, l);
  return () => window.removeEventListener(NAME, l);
}
