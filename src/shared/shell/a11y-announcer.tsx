"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { resolve } from "./model";

const nextAnnouncerText = () => document.getElementsByTagName("next-route-announcer")[0]?.shadowRoot?.textContent?.trim() ?? "";

export function RouteAnnouncer() {
  const pathname = usePathname() ?? "/";
  const [text, setText] = useState("");
  const prev = useRef<string | null>(null);

  useEffect(() => {

    if (prev.current === null || prev.current === pathname) { prev.current = pathname; return; }
    prev.current = pathname;
    const r = resolve(pathname);
    const say = `${r.title}, ${r.wsName}`;
    setText("");
    const t = window.setTimeout(() => {
      const title = document.getElementById("page-title");
      const active = document.activeElement;

      if (title && active === title) return;
      const lost = !active || active === document.body || !active.isConnected;

      if (title && lost) { title.focus({ preventScroll: true }); return; }
      const fromNext = nextAnnouncerText();
      if (fromNext && fromNext === document.title && document.title.includes(r.title)) { setText(""); return; }
      setText(say);
    }, 500);
    return () => window.clearTimeout(t);
  }, [pathname]);

  return <div className="pf-v6-screen-reader" role="status" aria-live="polite" aria-atomic="true">{text}</div>;
}
