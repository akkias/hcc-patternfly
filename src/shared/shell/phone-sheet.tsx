"use client";

import { usePathname } from "next/navigation";
import { useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Backdrop, PageContext } from "@patternfly/react-core";

export function PhoneSheet() {
  const { isMobile, isSidebarOpen, onSidebarToggle, isManagedSidebar } = useContext(PageContext);
  const open = isManagedSidebar && isMobile && isSidebarOpen;
  const pathname = usePathname();
  const scrim = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const shown = () => !!scrim.current && getComputedStyle(scrim.current).display !== "none";
  const close = () => {
    onSidebarToggle();
    document.getElementById("nav-toggle")?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && shown()) { e.preventDefault(); close(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const last = useRef(pathname);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    if (open) onSidebarToggle();
  }, [pathname, open, onSidebarToggle]);

  if (!mounted || !open) return null;
  return createPortal(<Backdrop ref={scrim} className="hcc-shell-scrim" aria-hidden onClick={close} />, document.body);
}
