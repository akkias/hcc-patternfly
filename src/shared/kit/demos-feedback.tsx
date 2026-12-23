"use client";

import { useEffect, useRef, useState } from "react";
import type { CheckSection } from "@shared/ComponentCheck";
import type { ToastLike } from "@shared/toasts";
import { Button } from "@shared/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@shared/ui/toggle-group";
import { EmptyState, type EmptyKind } from "./EmptyState";
import s from "./demos.module.css";

export type ToastFn = (t: ToastLike) => void;
function ToastDemo({ toast }: { toast: ToastFn }) {
  const [note, setNote] = useState("");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const three = () => [
    { title: "Subscription attached", tone: "success" as const },
    { title: "Maintenance starts at 02:00 UTC", body: "ocp-prod-east moves to OpenShift 4.19." },
    { title: "Could not reach rhel-stage-07", body: "The connection timed out after 30 seconds.", tone: "danger" as const },
  ].forEach((t, i) => timers.current.push(window.setTimeout(() => toast(t), i * 250)));
  return (
    <div className={s.stack}>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={three}>Show three</Button>
        <Button variant="outline" onClick={() => toast({ title: "Subscription attached", tone: "success" })}>Success</Button>
        <Button variant="outline" onClick={() => toast({ title: "Could not reach rhel-stage-07", body: "The connection timed out after 30 seconds.", tone: "danger" })}>Danger</Button>
        <Button variant="outline" onClick={() => { setNote("3 recommendations archived."); toast({ title: "Archived 3 recommendations", tone: "success", action: { label: "Undo", run: () => setNote("Archive undone.") } }); }}>With Undo</Button>
      </div>
      <p className={s.muted} role="status">{note || "Show three, then hover the stack or press Alt+T."}</p>
    </div>
  );
}

const KINDS: { kind: EmptyKind; label: string }[] = [
  { kind: "no-results", label: "No results" },
  { kind: "offline", label: "Offline" },
  { kind: "caught-up", label: "Caught up" },
  { kind: "not-found", label: "Not found" },
  { kind: "first-use", label: "First use" },
];
const ACTION: Partial<Record<EmptyKind, React.ReactNode>> = {
  "no-results": <Button variant="outline">Clear filters</Button>,
  offline: <Button variant="outline">Try again</Button>,
  "not-found": <><Button variant="outline">Back to inventory</Button><Button variant="ghost">Search systems</Button></>,
  "first-use": <Button>Create a plan</Button>,
};
function EmptyDemo() {
  const [kind, setKind] = useState<EmptyKind>("no-results");
  return (
    <div className={s.stack}>
      <ToggleGroup type="single" spacing={0} aria-label="Kind" value={kind} onValueChange={(v) => { if (v) setKind(v as EmptyKind); }}>
        {KINDS.map((k) => <ToggleGroupItem key={k.kind} value={k.kind}>{k.label}</ToggleGroupItem>)}
      </ToggleGroup>
      <EmptyState kind={kind} action={ACTION[kind]} />
    </div>
  );
}

export const toastSection = (toast: ToastFn): CheckSection => ({
  id: "toasts", title: "Toast stack",
  note: "Toasts collapse into a stack. Hover it or focus it with the keyboard and it fans out, and every timer pauses until you leave. Alt+T focuses the newest toast and Escape dismisses it.",
  rows: [{ label: "Try it", items: <ToastDemo toast={toast} /> }],
});
export const emptySection: CheckSection = {
  id: "empty", title: "Empty states",
  note: "What is missing, why, and one thing to do. Five kinds share one component. When the kind changes, the words crossfade and the change is announced.",
  rows: [{ label: "Kinds", items: <EmptyDemo /> }],
};
