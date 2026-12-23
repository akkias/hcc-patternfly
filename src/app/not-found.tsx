"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@shared/pf/AppShell";
import { ShellPage } from "@shared/shell/ShellPage";
import { NotFoundPage } from "@shared/shell/page-not-found";
import { routePage } from "@shared/shell/page-routes";
import { stripBase } from "@shared/static/base-path";

export default function NotFound() {
  const [path, setPath] = useState<string | null>(null);
  useEffect(() => {
    const p = stripBase(window.location.pathname).replace(/\/$/, "") || "/";
    setPath(routePage(p).kind === "not-found" ? "" : p);
  }, []);
  if (path === null) return null;
  return <AppShell>{path ? <ShellPage path={path} /> : <NotFoundPage />}</AppShell>;
}
