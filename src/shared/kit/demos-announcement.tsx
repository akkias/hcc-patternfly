"use client";

import { useState } from "react";
import type { CheckSection } from "@shared/ComponentCheck";
import { setAnnouncement } from "@shared/announcement/announcement";
import { Button } from "@shared/ui/button";
import { AnnouncementBar, type Announcement } from "./AnnouncementBar";
import s from "./demos-announcement.module.css";

const stay = (label: string) => ({ label, onClick: () => {} });
const RELEASE: Announcement = { id: "release", message: "OpenShift 4.20 is ready for your clusters.", action: stay("See what is new") };
const SERVICES: Announcement = { id: "services", message: "All services now shows what is left to set up.", action: stay("See services") };
const LONG: Announcement = { id: "long", message: "Sign-in, the subscription inventory and every remediation playbook in Production, Staging and Disaster recovery pause for maintenance on Saturday from 02:00 to 04:00 UTC.", action: stay("See the full schedule") };

function Sample({ messages, tone }: { messages: Announcement[]; tone?: "neutral" | "inverted" }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={s.page}>
      <div className="t-acc-panel" data-open={open} inert={!open}>
        <div className="t-acc-panel-inner"><AnnouncementBar messages={messages} tone={tone} onDismiss={() => setOpen(false)} /></div>
      </div>
      <div className={s.body}>{open ? <><i /><i /></> : <Button variant="outline" size="sm" onClick={() => setOpen(true)}>Show again</Button>}</div>
    </div>
  );
}

function CountdownSample() {

  const [to] = useState(() => Date.now() + (2 * 24 + 5) * 3_600_000);
  return <Sample messages={[{ id: "window", message: "Maintenance pauses sign-in for two hours.", countdown: { to, label: "Starts in" }, action: stay("See the schedule") }]} />;
}

export const announcementSection: CheckSection = {
  id: "announcement-bar", title: "Announcement bar",
  note: "One slim line above the whole console for news that concerns everybody, such as a release or planned maintenance. One short sentence and at most one action. Several messages take turns, and stop while you hover, focus or pause them. Use an alert for one page or form, and a toast for something just done.",
  rows: [
    { label: "Inverted", items: <Sample tone="inverted" messages={[RELEASE]} /> },
    { label: "Neutral", items: <Sample messages={[RELEASE]} /> },
    { label: "Several messages", items: <Sample tone="inverted" messages={[RELEASE, SERVICES, { id: "survey", message: "Tell us how the new dashboard works for you." }]} /> },
    { label: "With a countdown", items: <CountdownSample /> },
    { label: "Very long message", items: <Sample messages={[LONG]} /> },
    { label: "Above this console", items: <Button variant="outline" onClick={() => setAnnouncement(true)}>Show the console announcement</Button> },
  ],
};
