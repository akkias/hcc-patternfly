"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { CommandCenter } from "@shared/console/CommandCenter";
import { onShell, type ShellEvent } from "./events";
import { PreferencesDialog } from "./keys-preferences";
import type { SettingsSectionId } from "./settings-modal";
import { ShellShortcutsDialog } from "./keys-shortcuts";
import { RouteAnnouncer } from "./a11y-announcer";

type Open = { which: ShellEvent | null; query: string; section?: SettingsSectionId };
const CLOSED: Open = { which: null, query: "" };

const SECTION: Record<string, SettingsSectionId> = { layout: "appearance", appearance: "appearance", shell: "appearance", home: "home", version: "home", profile: "profile", shortcuts: "shortcuts", share: "demo", demo: "demo" };

function opener(): HTMLElement | null {
  const a = document.activeElement as HTMLElement | null;
  if (!a || a === document.body) return null;
  if (a.closest("[role='menu'], .pf-v6-c-menu")) return document.querySelector<HTMLElement>("button[aria-expanded='true']") ?? a;
  return a;
}

export function ShellOverlays() {
  const [state, setState] = useState<Open>(CLOSED);
  const current = useRef<Open>(CLOSED);
  const back = useRef<{ el: HTMLElement | null; path: string } | null>(null);
  const pathname = usePathname() ?? "/";
  const path = useRef(pathname);
  useEffect(() => { path.current = pathname; }, [pathname]);

  const show = (next: Open) => { current.current = next; setState(next); };

  useEffect(() => onShell((event, detail) => {
    const s = current.current;

    if (!s.which && !back.current) back.current = { el: opener(), path: path.current };

    if (event === "command-center" && s.which === "command-center" && !detail.query) show(CLOSED);
    else show({ which: event, query: detail.query ?? "", section: SECTION[detail.section ?? ""] });
  }), []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const want = q.get("settings");
    if (want === null) return;
    q.delete("settings");
    const qs = q.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    show({ which: "preferences", query: "", section: SECTION[want] ?? "appearance" });
  }, [pathname]);

  useEffect(() => {
    if (state.which || !back.current) return;
    const { el, path: from } = back.current;
    back.current = null;
    const t = window.setTimeout(() => {
      if (from !== path.current) return;
      const target = el?.isConnected ? el : document.getElementById("page-title");
      target?.focus({ preventScroll: true });
    }, 0);
    return () => window.clearTimeout(t);
  }, [state.which]);

  const close = () => show(CLOSED);
  return (
    <>
      <CommandCenter live open={state.which === "command-center"} initialQuery={state.query}
        onOpenChange={(o) => { if (!o && current.current.which === "command-center") close(); }} />
      <ShellShortcutsDialog open={state.which === "shortcuts"} onClose={close} />
      <PreferencesDialog open={state.which === "preferences"} onClose={close} section={state.section} />
      <RouteAnnouncer />
    </>
  );
}
