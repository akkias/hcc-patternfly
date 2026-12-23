"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Badge, Breadcrumb, BreadcrumbItem, Dropdown, DropdownItem, DropdownList, MenuToggle, Tab, TabTitleText, Tabs as PfTabs, Title } from "@patternfly/react-core";
import { CircleAlert, MoreHoriz, TriangleAlert, WarningCircleSolid } from "@shared/icons";
import { Lbl } from "@shared/pf/Lbl";
import { Button } from "@shared/ui/button";
import s from "./page-header.module.css";

export type PageCrumb = { label: string; href?: string };
export type PageStatus = { label: string; tone?: "neutral" | "important" | "critical" };
export type PageAction = {
  id: string;
  label: string;
  icon?: React.ElementType;
  onSelect?: () => void;
  primary?: boolean;

  danger?: boolean;
  disabled?: boolean;
};
export type PageTab = { id: string; label: string; count?: number;  panelId?: string };

export type PageHeaderProps = {
  title: React.ReactNode;

  name?: string;

  titleId?: string;
  breadcrumb?: PageCrumb[];

  eyebrow?: React.ReactNode;
  status?: PageStatus;

  summary?: React.ReactNode;
  actions?: PageAction[];

  buttons?: React.ReactNode;

  maxActions?: number;
  tabs?: PageTab[];
  tab?: string;
  onTabChange?: (id: string) => void;

  sticky?: boolean;
};

export function PageHeader({ title, name, titleId, breadcrumb, eyebrow, status, summary, actions = [], buttons, maxActions = 3, tabs, tab, onTabChange, sticky = true }: PageHeaderProps) {
  const sentinel = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const [condensed, setCondensed] = useState(false);

  useEffect(() => {
    const el = sentinel.current;
    if (!sticky || !el) return;
    const root = scrollParent(el);

    const under = stuckAbove(el, root);
    stick.current?.style.setProperty("--kit-stick-top", `${under}px`);
    const io = new IntersectionObserver(([e]) => {
      const top = e.rootBounds?.top ?? 0;
      setCondensed(!e.isIntersecting && e.boundingClientRect.bottom <= top + 1);
    }, { root, rootMargin: `${-under}px 0px 0px 0px` });
    io.observe(el);
    return () => io.disconnect();
  }, [sticky]);

  const ordered = [...actions.filter((a) => a.primary), ...actions.filter((a) => !a.primary)];
  const primary = ordered[0]?.primary ? ordered[0] : null;
  const text = name ?? (typeof title === "string" ? title : "Page");

  return (
    <>
      {sticky && (
        <div ref={stick} className={s.stick}>
          <div className={s.compact} data-on={condensed || undefined} inert={!condensed}>
            <div className={s.compactLead}>
              <span className={s.compactTitle} title={text}>{title}</span>
              {status && <Status status={status} />}
            </div>
            {tabs && <div className={s.compactTabs}><Tabs tabs={tabs} value={tab} onChange={onTabChange} label={`${text} sections`} compact /></div>}
            <Actions shown={primary ? [primary] : []} more={primary ? ordered.slice(1) : ordered} />
          </div>
        </div>
      )}
      <header className={s.header}>
        {breadcrumb && breadcrumb.length > 0 && (
          <Breadcrumb className="pfk-crumbs">
            {breadcrumb.map((c, i) => (
              <BreadcrumbItem key={`${c.label}-${i}`} isActive={!c.href && i === breadcrumb.length - 1}
                render={c.href ? ({ className, ariaCurrent }) => <Link href={c.href!} className={className} aria-current={ariaCurrent}>{c.label}</Link> : undefined}>
                {c.href ? undefined : c.label}
              </BreadcrumbItem>
            ))}
          </Breadcrumb>
        )}
        <div className={s.main}>
          <div className={s.lead}>
            {eyebrow && <div>{eyebrow}</div>}
            <div className={s.titleRow}>
              <Title headingLevel="h1" size="2xl" id={titleId} tabIndex={titleId ? -1 : undefined} className={s.title}>{title}</Title>
              {status && <Status status={status} />}
            </div>
            {summary && <div className={s.summary}>{summary}</div>}
          </div>
          {buttons ? <div className={`${s.actions} ${s.wrap}`}>{buttons}</div> : <Actions shown={ordered.slice(0, maxActions)} more={ordered.slice(maxActions)} />}
        </div>
        {tabs && <Tabs tabs={tabs} value={tab} onChange={onTabChange} label={`${text} sections`} />}
        <div ref={sentinel} className={s.sentinel} aria-hidden />
      </header>
    </>
  );
}

function Status({ status }: { status: PageStatus }) {
  const tone = status.tone ?? "neutral";
  return (
    <Lbl tone={tone === "neutral" ? "low" : tone} className={s.statusLbl}
      icon={tone === "critical" ? <WarningCircleSolid aria-hidden /> : tone === "important" ? <TriangleAlert aria-hidden /> : undefined}>
      {status.label}
    </Lbl>
  );
}

function Actions({ shown, more }: { shown: PageAction[]; more: PageAction[] }) {
  const [open, setOpen] = useState(false);
  if (shown.length + more.length === 0) return null;
  return (
    <div className={s.actions}>
      {shown.map((a) => {
        const Icon = a.icon ?? (a.danger ? CircleAlert : null);
        return (
          <Button key={a.id} variant={a.primary ? "default" : "outline"} disabled={a.disabled} onClick={a.onSelect} className={a.danger ? s.danger : undefined}>
            {Icon && <Icon aria-hidden />}
            {a.label}
          </Button>
        );
      })}
      {more.length > 0 && (
        <Dropdown
          isOpen={open}
          onOpenChange={setOpen}
          onSelect={() => setOpen(false)}
          popperProps={{ position: "end" }}
          toggle={(ref) => (
            <MenuToggle ref={ref} variant="plain" aria-label="More actions" isExpanded={open} onClick={() => setOpen(!open)} className="pfk-icon-toggle">
              <MoreHoriz aria-hidden />
            </MenuToggle>
          )}
          className="hcc-menu"
        >
          <DropdownList>
            {more.map((a) => {
              const Icon = a.icon ?? (a.danger ? CircleAlert : null);
              return (
                <DropdownItem key={a.id} isDisabled={a.disabled} onClick={a.onSelect} isDanger={a.danger} icon={Icon ? <Icon aria-hidden /> : undefined}>
                  {a.label}
                </DropdownItem>
              );
            })}
          </DropdownList>
        </Dropdown>
      )}
    </div>
  );
}

function Tabs({ tabs, value, onChange, label, compact }: { tabs: PageTab[]; value?: string; onChange?: (id: string) => void; label: string; compact?: boolean }) {
  const current = value ?? tabs[0]?.id;
  return (
    <PfTabs activeKey={current} onSelect={(_e, k) => onChange?.(String(k))} aria-label={label} className={`pfk-page-tabs ${compact ? s.tabsCompact : s.tabs}`} usePageInsets={false}>
      {tabs.map((t) => (
        <Tab key={t.id} eventKey={t.id} tabContentId={t.panelId}
          title={<TabTitleText>{t.label}{t.count != null && <> <Badge isRead className="pfk-tab-count">{t.count.toLocaleString("en-US")}</Badge></>}</TabTitleText>} />
      ))}
    </PfTabs>
  );
}

function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if (o === "auto" || o === "scroll") return p;
  }
  return null;
}

function stuckAbove(el: HTMLElement, root: HTMLElement | null): number {
  let sum = 0;
  for (let p: HTMLElement | null = el.parentElement; p && p !== root; p = p.parentElement) {
    for (let q = p.previousElementSibling; q; q = q.previousElementSibling) {
      const c = getComputedStyle(q);
      if (c.position === "sticky" && c.top === "0px") sum += (q as HTMLElement).offsetHeight;
    }
  }
  return sum;
}
