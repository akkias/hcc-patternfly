"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { GO_PATH, GO_WINDOW_MS, KEYS, goTarget, isChord } from "@shared/shortcuts";
import { openShell } from "@shared/shell/events";
import { resolve, wsHref } from "@shared/shell/model";
import { shell } from "@shared/shell/state";

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || !!t.closest("[role='combobox'], [role='listbox'], [role='menu'], [role='grid']"));

const overlayOpen = () => !!document.querySelector(".pf-v6-c-modal-box, [role='dialog'][aria-modal='true'], .pf-v6-c-drawer.pf-m-expanded .pfk-drawer-panel");

function focusFilter() {
  const fields = [...document.querySelectorAll<HTMLInputElement>("#main input[type='search'], #main .pf-v6-c-search-input input, #main .pf-v6-c-text-input-group__text-input")]
    .filter((f) => !f.readOnly && !f.disabled && f.getClientRects().length > 0);
  const inView = fields.find((f) => { const r = f.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; });
  const field = inView ?? fields[0];
  if (field) { field.focus(); field.select?.(); }
  else openShell("command-center");
}

const G = KEYS.home.split(" ")[0].toLowerCase();

export function GlobalShortcuts() {
  const router = useRouter();
  const pathname = usePathname();

  const at = useRef({ router, pathname });
  useEffect(() => { at.current = { router, pathname }; }, [router, pathname]);

  useEffect(() => {
    let gAt = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;

      if (isChord(e, KEYS.search)) { e.preventDefault(); openShell("command-center"); return; }
      if (isChord(e, KEYS.ask)) { e.preventDefault(); shell.toggleAsk(); return; }

      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing(e.target) || overlayOpen()) { gAt = 0; return; }

      if (gAt) {
        const inTime = Date.now() - gAt <= GO_WINDOW_MS;
        gAt = 0;
        const id = inTime ? goTarget(e.key) : undefined;
        if (id) {
          e.preventDefault();
          if (id === "preferences") { openShell("preferences"); return; }
          const { ws } = resolve(at.current.pathname ?? "/");
          at.current.router.push(`${wsHref(ws)}${GO_PATH[id]}`);
          return;
        }
        if (inTime) return;
      }

      if (e.key.toLowerCase() === G && !e.shiftKey) { gAt = Date.now(); return; }
      if (e.key === KEYS.sidebar) {
        const layout = document.documentElement.dataset.shell;
        if (layout === "masthead") return;
        e.preventDefault();

        if (layout === "pf") { document.getElementById("nav-toggle")?.click(); return; }
        shell.toggleFolded();
      } else if (e.key === KEYS.filter) {
        e.preventDefault();
        focusFilter();
      } else if (e.key === KEYS.shortcuts) {
        e.preventDefault();
        openShell("shortcuts");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
