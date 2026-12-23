"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Button, EmptyState, EmptyStateActions, EmptyStateBody, EmptyStateFooter, Flex, FlexItem, NotificationDrawer, NotificationDrawerBody,
  NotificationDrawerHeader, NotificationDrawerList, NotificationDrawerListItem, NotificationDrawerListItemBody,
  NotificationDrawerListItemHeader, ToggleGroup, ToggleGroupItem, Tooltip,
} from "@patternfly/react-core";
import { useAwaySince, useNow } from "@a/data/os-store";
import { FIXTURE_NOW } from "@a/data/seed/clock";
import { NOTIFICATIONS } from "@a/data/seed/records";
import { SERVICE_BY_ID } from "@a/data/seed/services";
import { live, useLive } from "@a/data/stores";
import { absTime, relTime } from "@a/lib/format";
import { SeverityIcon } from "@a/components/app/status";
import { ServiceLogo } from "@a/components/app/service-logo";
import { groupNotifications, sinceLastVisit } from "@shared/notifications";
import { ArrowRightIcon, BellIcon, CheckCircleIcon, CheckIcon, CogIcon, InboxIcon, TimesIcon } from "@shared/pf/pf-icons";
import { resolve, serviceHref, wsHref } from "./model";
import { shell, shellStore } from "./state";

let open = false;
const listeners = new Set<() => void>();
const setOpen = (next: boolean) => { if (next !== open) { open = next; listeners.forEach((l) => l()); } };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export const notifyDrawer = {

  toggle: () => { if (!open) shell.setAsk(false); setOpen(!open); },
  close: () => setOpen(false),
};
if (typeof window !== "undefined") shellStore.subscribe(() => { if (open && shellStore.get().askOpen) setOpen(false); });
export const useNotifyOpen = () => useSyncExternalStore(subscribe, () => open, () => false);

type Level = "critical" | "important" | "moderate" | "low" | "info";
const LEVELS: Level[] = ["critical", "important", "moderate", "low", "info"];
const LABEL: Record<Level, string> = { critical: "Critical", important: "Important", moderate: "Moderate", low: "Low", info: "Info" };
const VARIANT = { critical: "danger", important: "warning", moderate: "warning", low: "info", info: "info" } as const;
const DAY = 86_400_000;

const groupOf = (at: string, now: number) => {
  const d = Math.floor(Date.parse(at) / DAY), today = Math.floor(now / DAY);
  return d >= today ? "Today" : d === today - 1 ? "Yesterday" : "Earlier";
};

export function useNotifications() {
  const { ws } = resolve(usePathname());
  const since = sinceLastVisit(useAwaySince(ws), FIXTURE_NOW);
  const state = useLive();
  return useMemo(() => {
    const gone = state.dismissedNotifications ?? [], forced = state.unreadNotifications ?? [];
    const all = groupNotifications(NOTIFICATIONS.filter((n) => n.workspace === ws)).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    const rows = all.filter((n) => !gone.includes(n.id))
      .map((n) => ({ ...n, unread: forced.includes(n.id) || (Date.parse(n.at) > since && !state.readNotifications.includes(n.id)) }));
    return { ws, rows, unread: rows.filter((n) => n.unread).length, dismissed: all.filter((n) => gone.includes(n.id)).map((n) => n.id) };
  }, [ws, since, state]);
}

export function ShellNotificationDrawer() {
  const router = useRouter();
  const now = useNow();
  const isOpen = useNotifyOpen();
  const { ws, rows, unread, dismissed } = useNotifications();
  const [view, setView] = useState<"all" | "unread">("all");
  const [levels, setLevels] = useState<Level[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) notifyDrawer.close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const inView = useMemo(() => rows.filter((n) => view === "all" || n.unread), [rows, view]);
  const shown = useMemo(() => inView.filter((n) => !levels.length || levels.includes(n.severity as Level)), [inView, levels]);
  const groups = useMemo(() => {
    const g = new Map<string, typeof shown>();
    for (const n of shown) { const k = groupOf(n.at, now); g.set(k, [...(g.get(k) ?? []), n]); }
    return [...g.entries()];
  }, [shown, now]);
  const present = LEVELS.filter((l) => rows.some((n) => n.severity === l));
  const toggleLevel = (l: Level) => setLevels((ls) => (ls.includes(l) ? ls.filter((x) => x !== l) : [...ls, l]));
  const go = (href: string, id?: string) => { if (id) live.markRead([id]); notifyDrawer.close(); router.push(href); };
  const caughtUp = view === "unread" && !levels.length && inView.length === 0;

  return (
    <NotificationDrawer className="hcc-notify">
      <NotificationDrawerHeader title="Notifications" customText={unread ? `${unread} unread` : " "} onClose={notifyDrawer.close} closeButtonAriaLabel="Close notifications">
        <Tooltip content="Notification settings">
          <Button variant="plain" className="hcc-iconbtn" icon={<CogIcon />} aria-label="Notification settings" onClick={() => go(serviceHref(ws, "console-settings"))} />
        </Tooltip>
      </NotificationDrawerHeader>

      <Flex direction={{ default: "column" }} gap={{ default: "gapSm" }} className="hcc-notify-bar pf-v6-u-px-md pf-v6-u-py-sm">
        <Flex justifyContent={{ default: "justifyContentSpaceBetween" }} alignItems={{ default: "alignItemsCenter" }} flexWrap={{ default: "nowrap" }} gap={{ default: "gapSm" }}>
          <ToggleGroup aria-label="Show" isCompact>
            <ToggleGroupItem text={<>All <span className="hcc-notify-n">{rows.length}</span></>} isSelected={view === "all"} onChange={() => setView("all")} />
            <ToggleGroupItem text={<>Unread <span className="hcc-notify-n">{unread}</span></>} isSelected={view === "unread"} onChange={() => setView("unread")} />
          </ToggleGroup>
          <Button variant="link" size="sm" icon={<CheckIcon />} isDisabled={!unread} onClick={() => live.markRead(rows.filter((n) => n.unread).map((n) => n.id))}>Mark all as read</Button>
        </Flex>
        {present.length > 1 && (
          <Flex alignItems={{ default: "alignItemsCenter" }} gap={{ default: "gapSm" }}>
            <ToggleGroup aria-label="Filter by severity" isCompact>
              {present.map((l) => {
                const count = inView.filter((n) => n.severity === l).length;
                return (
                  <ToggleGroupItem key={l} icon={<SeverityIcon severity={l} />} text={<>{LABEL[l]} <span className="hcc-notify-n">{count}</span></>}
                    isSelected={levels.includes(l)} isDisabled={!count && !levels.includes(l)} onChange={() => toggleLevel(l)} />
                );
              })}
            </ToggleGroup>
            {levels.length > 0 && <Button variant="link" size="sm" isInline onClick={() => setLevels([])}>Clear</Button>}
          </Flex>
        )}
      </Flex>

      <NotificationDrawerBody>
        {shown.length === 0 ? (
          <EmptyState variant="sm" headingLevel="h3" icon={caughtUp ? CheckCircleIcon : rows.length ? BellIcon : InboxIcon} status={caughtUp ? "success" : undefined}
            titleText={caughtUp ? "You’re all caught up" : rows.length ? "No notifications match" : "No notifications yet"}>
            <EmptyStateBody>
              {caughtUp ? "Everything here has been read. New events will show up at the top." : rows.length ? "Try another severity, or show all notifications." : "Events from your services will appear here as they happen."}
            </EmptyStateBody>
            {!caughtUp && levels.length > 0 && (
              <EmptyStateFooter><EmptyStateActions><Button variant="secondary" size="sm" onClick={() => setLevels([])}>Clear filters</Button></EmptyStateActions></EmptyStateFooter>
            )}
          </EmptyState>
        ) : groups.map(([label, items]) => (
          <section key={label} aria-labelledby={`hcc-ng-${label}`}>
            <h3 id={`hcc-ng-${label}`} className="hcc-notify-day pf-v6-u-px-lg pf-v6-u-py-sm pf-v6-u-font-size-xs pf-v6-u-font-weight-bold pf-v6-u-text-color-subtle">{label}</h3>
            <NotificationDrawerList aria-label={`${label} notifications`}>
              {items.map((n) => {
                const sev = n.severity as Level, svc = SERVICE_BY_ID[n.service];
                return (
                  <NotificationDrawerListItem key={n.id} variant={VARIANT[sev] ?? "info"} isRead={!n.unread} data-unread={n.unread || undefined} onClick={() => go(`/${ws}${n.href}`, n.id)}>
                    <NotificationDrawerListItemHeader title={n.title} headingLevel="h4" truncateTitle={2} variant={VARIANT[sev] ?? "info"}
                      srTitle={`${n.unread ? "Unread. " : ""}${LABEL[sev] ?? ""}:`} icon={<SeverityIcon severity={n.severity} />}>
                      <Flex gap={{ default: "gapXs" }} flexWrap={{ default: "nowrap" }} className="hcc-notify-acts" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                        <Tooltip content={n.unread ? "Mark as read" : "Mark as unread"}>
                          <Button variant="plain" size="sm" className="hcc-iconbtn" icon={n.unread ? <CheckIcon /> : <BellIcon />}
                            aria-label={`${n.unread ? "Mark as read" : "Mark as unread"}: ${n.title}`} onClick={() => (n.unread ? live.markRead([n.id]) : live.markUnread([n.id]))} />
                        </Tooltip>
                        <Tooltip content="Dismiss">
                          <Button variant="plain" size="sm" className="hcc-iconbtn" icon={<TimesIcon />} aria-label={`Dismiss: ${n.title}`} onClick={() => live.dismiss([n.id])} />
                        </Tooltip>
                      </Flex>
                    </NotificationDrawerListItemHeader>
                    <NotificationDrawerListItemBody
                      timestamp={
                        <Flex alignItems={{ default: "alignItemsCenter" }} gap={{ default: "gapSm" }} flexWrap={{ default: "nowrap" }} className="pf-v6-u-font-size-xs pf-v6-u-text-color-subtle">
                          <FlexItem className="pf-v6-u-font-weight-bold pf-v6-u-text-color-regular">{LABEL[sev]}</FlexItem>
                          <FlexItem aria-hidden>·</FlexItem>
                          <Flex alignItems={{ default: "alignItemsCenter" }} gap={{ default: "gapXs" }} flexWrap={{ default: "nowrap" }}>
                            {svc && <ServiceLogo service={svc} className="hcc-notify-logo" />}
                            <FlexItem>{svc?.shortName ?? n.service}</FlexItem>
                          </Flex>
                          <FlexItem aria-hidden>·</FlexItem>
                          <FlexItem><time dateTime={n.at} title={absTime(n.at)} suppressHydrationWarning>{relTime(n.at, now)}</time></FlexItem>
                        </Flex>
                      }>
                      {n.body && <span className="hcc-notify-body pf-v6-u-font-size-xs pf-v6-u-text-color-subtle">{n.body}</span>}
                    </NotificationDrawerListItemBody>
                  </NotificationDrawerListItem>
                );
              })}
            </NotificationDrawerList>
          </section>
        ))}
      </NotificationDrawerBody>

      <Flex justifyContent={{ default: "justifyContentFlexEnd" }} alignItems={{ default: "alignItemsCenter" }} gap={{ default: "gapSm" }} className="hcc-notify-foot pf-v6-u-px-md pf-v6-u-py-sm">
        {dismissed.length > 0 && (
          <FlexItem align={{ default: "alignLeft" }}>
            <Button variant="link" size="sm" isInline onClick={() => live.undismiss(dismissed)}>Restore {dismissed.length} dismissed</Button>
          </FlexItem>
        )}
        <Button variant="secondary" size="sm" icon={<ArrowRightIcon />} iconPosition="end" onClick={() => go(wsHref(ws, "inbox"))}>View all in the inbox</Button>
      </Flex>
    </NotificationDrawer>
  );
}
