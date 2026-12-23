"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { INBOX_TAB_IDS, InboxView, type InboxTabId } from "./inbox-view";
import type { Resolved } from "./model";
import { PageFrame } from "./page-frame";

const isTab = (t: string | null): t is InboxTabId => !!t && (INBOX_TAB_IDS as string[]).includes(t);

export function InboxPage({ r }: { r: Resolved }) {
  const params = useSearchParams();
  const raw = params.get("tab");
  const [tab, setTab] = useState<InboxTabId>(isTab(raw) ? raw : "open");

  useEffect(() => { setTab(isTab(raw) ? raw : "open"); }, [raw]);
  const onTabChange = (t: InboxTabId) => {
    setTab(t);
    const next = new URLSearchParams(params.toString());
    if (t === "open") next.delete("tab"); else next.set("tab", t);
    const qs = next.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  };
  return (
    <PageFrame header={{ title: "Inbox", summary: `Everything in ${r.wsName} that is waiting on a person.`, sticky: false }}>
      <InboxView ws={r.ws} wsName={r.wsName} readOnly={r.readOnly} tab={tab} onTab={onTabChange} />
    </PageFrame>
  );
}
