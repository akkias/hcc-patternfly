"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Breadcrumb, BreadcrumbItem, Button, Flex, FlexItem } from "@patternfly/react-core";
import { toast } from "@a/data/os-store";
import { HeaderTip } from "@shared/console/HeaderAction";
import { RhUiThumbtackFillIcon as ThumbtackFillIcon, RhUiThumbtackIcon as ThumbtackIcon } from "@shared/pf/pf-icons";
import { serviceHref } from "./model";
import { routePage } from "./page-routes";
import { shell, useShell } from "./state";
import { ServiceIcon } from "./sidebar-parts";

export function PfLayoutCrumbs() {
  const pathname = usePathname() ?? "/";
  const { kind, r } = routePage(pathname);
  const { pins } = useShell();
  const known = kind !== "not-found";
  const pinned = pins.some((p) => p.href === pathname);
  const pinOff = !pinned && (!known || r.readOnly);
  const pinLabel = pinned ? "Unpin this page" : !known ? "This page can't be pinned" : r.readOnly ? "This workspace is read-only, so it takes no new pins" : "Pin this page";
  const togglePin = () => {
    shell.togglePin({ href: pathname, label: r.title, kind: kind === "record" ? "Record" : r.service ? r.service.shortName : "Page" });
    toast({ title: pinned ? `Unpinned ${r.title}` : `Pinned ${r.title} to the sidebar` });
  };
  const crumbs = r.crumbs.map((c, i) => (i === 0 && r.service && !c.href ? { ...c, href: serviceHref(r.ws, r.service.id) } : c));
  return (
    <Flex className="hcc-pfl-crumbs" alignItems={{ default: "alignItemsCenter" }} justifyContent={{ default: "justifyContentFlexStart" }}
      flexWrap={{ default: "nowrap" }} gap={{ default: "gapSm" }}>
      <FlexItem>
        <Breadcrumb aria-label="You are here">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            const svcCrumb = r.service && c.href === serviceHref(r.ws, r.service.id);
            const body = svcCrumb ? <span className="hcc-crumb-svc"><ServiceIcon id={r.service!.id} icon={r.service!.icon} />{c.label}</span> : c.label;
            return (
              <BreadcrumbItem key={`${i}:${c.label}`} isActive={last}
                render={!last && c.href ? ({ className, ariaCurrent }) => <Link href={c.href!} className={className} aria-current={ariaCurrent}>{body}</Link> : undefined}>
                {last || !c.href ? body : undefined}
              </BreadcrumbItem>
            );
          })}
        </Breadcrumb>
      </FlexItem>
      <FlexItem className="pf-v6-u-flex-shrink-0">
        <HeaderTip content={pinLabel}>
          <Button variant="plain" className="hcc-cb-pin hcc-hdr-action" aria-pressed={pinned} aria-label={pinLabel} isAriaDisabled={pinOff}
            icon={pinned ? <ThumbtackFillIcon /> : <ThumbtackIcon />} onClick={pinOff ? undefined : togglePin} />
        </HeaderTip>
      </FlexItem>
    </Flex>
  );
}

export function usePfLayoutGroup(mainId: string) {
  useEffect(() => {
    const main = document.getElementById(mainId);
    const group = main?.querySelector<HTMLElement>(".hcc-pfl-group");
    if (!main || !group) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      main.toggleAttribute("data-stuck", document.documentElement.dataset.shell === "pf" && main.scrollTop > 0);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    const size = new ResizeObserver(() => main.style.setProperty("--hcc-pfl-group--Height", `${group.offsetHeight}px`));
    size.observe(group);
    read();
    main.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hcc-appearance", onScroll);
    return () => {
      size.disconnect();
      main.removeEventListener("scroll", onScroll);
      window.removeEventListener("hcc-appearance", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [mainId]);
}
