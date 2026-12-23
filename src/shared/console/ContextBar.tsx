"use client";

import { useEffect, useRef, useState } from "react";
import {
  Breadcrumb, BreadcrumbItem, Button, Divider, Label, LabelGroup, Popover, Progress, ProgressMeasureLocation, ProgressSize, TextArea,
} from "@patternfly/react-core";
import OpenshiftIcon from "@patternfly/react-icons/dist/esm/icons/openshift-icon";
import RhUiAiExperienceIcon from "@patternfly/react-icons/dist/esm/icons/rh-ui-ai-experience-icon";
import { toast } from "@a/data/os-store";
import { taskProgress, tasks, useRealNow, useTasks } from "@shared/remediation/runs";
import { CommandCenter } from "./CommandCenter";
import { HeaderTip } from "./HeaderAction";
import { SearchBar } from "./ConsoleChrome";
import { FreezeChip } from "./ShellExtras";
import { ArrowUpIcon, BellIcon, CheckIcon, EllipsisHIcon, PlusIcon, TasksIcon, RhUiThumbtackIcon as ThumbtackIcon, RhUiThumbtackFillIcon as ThumbtackFillIcon, TimesIcon, SearchIcon } from "@shared/pf/pf-icons";

type Run = { id: string; title: string; steps: string[]; startedAt: number; ms: number; stopped?: boolean };
const RUNS: Omit<Run, "startedAt">[] = [
  { id: "r1", title: "Patch kernel on OpenShift workers (rolling)", steps: ["Draining worker-3", "Patching worker-3", "Rebooting worker-3", "Checking worker-3"], ms: 90_000 },
  { id: "r2", title: "Harden sshd (CIS 5.2)", steps: ["Checking 18 systems", "Applying on 18 systems", "Verifying"], ms: 45_000 },
  { id: "r3", title: "Enable fapolicyd", steps: ["Done"], ms: 0 },
];

function progress(r: Run, now: number) {
  if (r.ms === 0) return { p: 1, status: "done" as const, step: "Finished on 12 systems" };
  const p = Math.min(1, (now - r.startedAt) / r.ms);
  if (r.stopped) return { p, status: "stopped" as const, step: "Stopped. Hosts already changed stay changed." };
  if (p >= 1) return { p, status: "done" as const, step: "Finished" };
  return { p, status: "running" as const, step: r.steps[Math.min(r.steps.length - 1, Math.floor(p * r.steps.length))] };
}

type RunView = { id: string; title: string; p: number; status: "running" | "done" | "stopped"; step: string; stop: () => void };

function TaskList({ rows, onClear }: { rows: RunView[]; onClear: () => void }) {
  if (rows.length === 0) return null;
  const running = rows.filter((s) => s.status === "running");
  const body = (
    <div className="hcc-tasks">
      <div className="hcc-tasks-head">
        <strong>Runs you started</strong>
        <Button variant="plain" size="sm" isDisabled={running.length === rows.length} onClick={onClear}>Clear finished</Button>
      </div>
      <ul className="hcc-tasks-list">
        {rows.map((r) => (
          <li key={r.id}>
            <div className="hcc-tasks-row">
              <div>
                <a href="#" onClick={(e) => { e.preventDefault(); toast({ title: `${r.title} opens here` }); }}>{r.title}</a>
                <span>{r.step}</span>
              </div>
              {r.status === "running"
                ? <Button variant="plain" size="sm" onClick={r.stop}>Stop</Button>
                : r.status === "done" ? <CheckIcon className="hcc-tasks-done" aria-label="Finished" /> : <TimesIcon className="hcc-tasks-stopped" aria-label="Stopped" />}
            </div>
            <Progress value={Math.round(r.p * 100)} size={ProgressSize.sm} measureLocation={ProgressMeasureLocation.none} aria-label={`${r.title}: ${Math.round(r.p * 100)}% done`}
              variant={r.status === "done" ? "success" : undefined} className="hcc-tasks-bar" data-stopped={r.status === "stopped" || undefined} />
          </li>
        ))}
      </ul>
      <Divider />
      <Button variant="link" isInline size="sm" className="hcc-tasks-all" onClick={() => toast({ title: "All remediation runs open here" })}>All remediation runs</Button>
    </div>
  );
  const lead = running[0];
  return (
    <Popover bodyContent={body} position="bottom-end" showClose={false} hasNoPadding hasAutoWidth aria-label="Runs you started" appendTo={() => document.body}>
      <HeaderTip content={lead ? `Activity: ${running.length} running, ${Math.round(lead.p * 100)}% done` : `Activity: ${rows.length} finished ${rows.length === 1 ? "run" : "runs"}`}><Button variant="plain" className="hcc-tool hcc-hdr-action" aria-label={`${running.length} running, ${rows.length - running.length} finished. Open activity`}
        icon={<span className="hcc-tool-badged"><TasksIcon /><span className="hcc-tool-badge">{running.length || rows.length}</span></span>} /></HeaderTip>
    </Popover>
  );
}

export function TaskCenter() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const t = Date.now();
    setRuns(RUNS.map((r, i) => ({ ...r, startedAt: t - i * 20_000 })));
    setNow(t);
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const rows = runs.map((r) => ({ id: r.id, title: r.title, ...progress(r, now), stop: () => setRuns((x) => x.map((y) => (y.id === r.id ? { ...y, stopped: true } : y))) }));
  return <TaskList rows={rows} onClear={() => setRuns((x) => x.filter((r) => progress(r, now).status === "running"))} />;
}

export function LiveTaskCenter({ ws }: { ws: string }) {
  const items = useTasks(ws);
  const now = useRealNow(items.some((t) => !t.cancelledAt && !t.settled));
  const rows = items.map((t): RunView => {
    const { p, status, step } = taskProgress(t, now || t.startedAt);
    return { id: t.id, title: t.title, p, status: status === "cancelled" ? "stopped" : status, step: status === "cancelled" ? "Stopped. Hosts already changed stay changed." : step, stop: () => tasks.cancel(t.id) };
  });
  return <TaskList rows={rows} onClear={() => tasks.clearFinished(Date.now())} />;
}

export function ContextBar({ askOpen, onAsk, folded }: { askOpen: boolean; onAsk: () => void; folded?: boolean }) {
  const [pinned, setPinned] = useState(false);
  const [unread, setUnread] = useState(12);
  const [cc, setCc] = useState<{ open: boolean; q: string }>({ open: false, q: "" });
  const openCc = (q = "") => setCc({ open: true, q });
  return (
    <header className="hcc-cb">
      <div className="hcc-cb-start">
        <Breadcrumb className="hcc-crumbs">
          {folded && <BreadcrumbItem to="#" onClick={(e) => e.preventDefault()}>Production</BreadcrumbItem>}
          <BreadcrumbItem to="#" onClick={(e) => e.preventDefault()}><span className="hcc-crumb-svc"><OpenshiftIcon />OpenShift</span></BreadcrumbItem>
          <BreadcrumbItem isActive>Clusters</BreadcrumbItem>
        </Breadcrumb>
        <HeaderTip content={pinned ? "Unpin this page" : "Pin this page"}><Button variant="plain" className="hcc-cb-pin hcc-hdr-action" aria-pressed={pinned} aria-label={pinned ? "Unpin this page" : "Pin this page"}
          icon={pinned ? <ThumbtackFillIcon /> : <ThumbtackIcon />}
          onClick={() => { setPinned(!pinned); toast({ title: pinned ? "Unpinned Clusters" : "Pinned Clusters to the sidebar" }); }} /></HeaderTip>
      </div>
      {!askOpen && <div className="hcc-cb-mid"><div className="hcc-searchbar-wrap"><SearchBar onOpen={(q) => openCc(q)} /></div></div>}
      <CommandCenter open={cc.open} onOpenChange={(o) => setCc((x) => ({ ...x, open: o }))} initialQuery={cc.q} />
      <div className="hcc-cb-end">
        {askOpen && <HeaderTip content="Search or ask (Ctrl K)"><Button variant="plain" className="hcc-tool hcc-hdr-action" icon={<SearchIcon />} aria-label="Search or ask (Ctrl K)" onClick={() => openCc()} /></HeaderTip>}
        <TaskCenter />
        <FreezeChip />
        <HeaderTip content={unread ? `Inbox activity, ${unread} unread` : "Inbox activity"}><Button variant="plain" className="hcc-tool hcc-hdr-action" aria-label={`Inbox activity, ${unread} unread`} onClick={() => { setUnread(0); toast({ title: "Inbox activity opens here" }); }}
          icon={<span className="hcc-tool-badged"><BellIcon />{unread > 0 && <span className="hcc-tool-badge">{unread > 9 ? "9+" : unread}</span>}</span>} /></HeaderTip>
        <HeaderTip content={askOpen ? "Close Ask" : "Ask Red Hat"}><Button variant="plain" className="hcc-tool hcc-hdr-action hcc-ask-toggle pfs-ask" aria-pressed={askOpen} aria-label={askOpen ? "Close Ask" : "Ask Red Hat"} icon={<RhUiAiExperienceIcon />} onClick={onAsk} /></HeaderTip>
      </div>
    </header>
  );
}

const SUGGESTIONS = ["What needs my attention?", "Why does ocp-prod-east have a warning?", "What should I do about rhel-prod-07?"];

export function AskPanel({ onClose }: { onClose: () => void }) {
  const [context, setContext] = useState(["Clusters", "Production"]);
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState<string[]>([]);
  const ref = useRef<HTMLTextAreaElement>(null);
  const send = (text: string) => { if (!text.trim()) return; setAsked((a) => [...a, text.trim()]); setQ(""); };
  return (
    <aside className="hcc-ask" aria-label="Ask">
      <div className="hcc-ask-head">
        <RhUiAiExperienceIcon className="hcc-ask-mark" />
        <strong>Ask</strong>
        <Button variant="plain" size="sm" icon={<EllipsisHIcon />} aria-label="Ask options" onClick={() => toast({ title: "Ask options open here" })} />
        <Button variant="plain" size="sm" className="pf-v6-u-ml-auto" icon={<TimesIcon />} aria-label="Close Ask" onClick={onClose} />
      </div>
      <div className="hcc-ask-body">
        {asked.length === 0 ? (
          <div className="hcc-ask-empty">
            <RhUiAiExperienceIcon />
            <p>Ask about your systems, recommendations and changes, or what to fix first.</p>
          </div>
        ) : (
          <ul className="hcc-ask-thread">
            {asked.map((a, i) => (
              <li key={i}><p className="hcc-ask-you">{a}</p><p className="hcc-ask-reply">Answers appear here. This sample doesn't reach the assistant.</p></li>
            ))}
          </ul>
        )}
      </div>
      {asked.length === 0 && (
        <div className="hcc-ask-suggest">
          {SUGGESTIONS.map((s) => <Label key={s} variant="outline" isCompact className="pfk-lbl" onClick={() => send(s)}>{s}</Label>)}
        </div>
      )}
      <form className="hcc-ask-composer" onSubmit={(e) => { e.preventDefault(); send(q); }}>
        {context.length > 0 && (
          <LabelGroup numLabels={4} aria-label="Context for this question">
            {context.map((c) => <Label key={c} isCompact variant="outline" className="pfk-lbl" onClose={() => setContext((x) => x.filter((y) => y !== c))} closeBtnAriaLabel={`Remove ${c} from the context`}>{c}</Label>)}
          </LabelGroup>
        )}
        <TextArea ref={ref} aria-label="Ask anything" placeholder="Ask anything or @ to add context" value={q} onChange={(_e, v) => setQ(v)} autoResize resizeOrientation="none" rows={2}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(q); } }} />
        <div className="pf-v6-u-display-flex pf-v6-u-align-items-center pf-v6-u-justify-content-space-between">
          <Button variant="plain" size="sm" icon={<PlusIcon />} aria-label="Add context" onClick={() => toast({ title: "Pick a page, system or cluster to add" })} />
          <Button variant="primary" size="sm" type="submit" icon={<ArrowUpIcon />} aria-label="Send" isDisabled={!q.trim()} className="hcc-ask-send" />
        </div>
      </form>
    </aside>
  );
}

export function ContextBarStage({ ask = false, folded }: { ask?: boolean; folded?: boolean }) {
  const [askOpen, setAskOpen] = useState(ask);
  return (
    <div className="hcc-cb-stage">
      <div className="hcc-cb-panel">
        <ContextBar askOpen={askOpen} onAsk={() => setAskOpen(!askOpen)} folded={folded} />
        <div className="hcc-sb-page hcc-cb-page" aria-hidden><span /><span /><span /></div>
      </div>
      {askOpen && <AskPanel onClose={() => setAskOpen(false)} />}
    </div>
  );
}
