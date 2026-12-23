"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, type ButtonProps } from "@patternfly/react-core";
import { ReadOnlyNote } from "@shared/console/ShellExtras";
import { PageHeader, type PageHeaderProps } from "@shared/kit/PageHeader";
import type { Resolved } from "./model";

let lastPath: string | null = null;

function scrollToTop(el: HTMLElement) {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll" || o === "overlay") && p.scrollTop) p.scrollTop = 0;
  }
  if (window.scrollY) window.scrollTo(0, 0);
}

export function usePageFocus(path: string) {
  useEffect(() => {
    if (lastPath === null) { lastPath = path; return; }
    if (lastPath === path) return;
    lastPath = path;
    const h = document.getElementById("page-title");
    if (!h) return;
    scrollToTop(h);
    if (h.tabIndex < 0 && !h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
  }, [path]);
}

export function ReadOnlyTop({ r }: { r: Pick<Resolved, "readOnly" | "wsName"> }) {
  return r.readOnly ? <ReadOnlyNote name={r.wsName} /> : null;
}

export function PageFrame({ header, children, service, roomy }: {
  header: Omit<PageHeaderProps, "titleId">; children?: React.ReactNode;

  service?: boolean;

  roomy?: boolean;
}) {
  return (
    <div className={service ? "hcc-pg hcc-pg-svc" : roomy ? "hcc-pg hcc-pg-roomy" : "hcc-pg"}>
      <PageHeader titleId="page-title" {...header} />
      {children !== undefined && <div className="hcc-pg-body">{children}</div>}
    </div>
  );
}

export function ButtonLink({ href, ...rest }: { href: string } & Omit<ButtonProps, "component" | "href">) {
  return <Button {...rest} component={Link as unknown as "a"} {...({ href } as object)} />;
}
