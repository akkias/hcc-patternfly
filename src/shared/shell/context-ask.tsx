"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button, Dropdown, DropdownItem, DropdownList, Label, LabelGroup, MenuToggle, TextArea } from "@patternfly/react-core";
import RhUiAiExperienceIcon from "@patternfly/react-icons/dist/esm/icons/rh-ui-ai-experience-icon";
import { ArrowUpIcon, EllipsisHIcon, PaperclipIcon, PlusIcon, SidebarCloseIcon } from "@shared/pf/pf-icons";
import { routePage } from "./page-routes";
import { shell, useShell } from "./state";

const SUGGESTIONS = ["What needs my attention?", "Why does ocp-prod-east have a warning?", "What should I do about rhel-prod-07?"];

const WIDTH_KEY = "hcc.assistant.width";
const W_DEFAULT = 384, W_MIN = 320, W_MAX = 560;
const wMax = () => Math.max(W_MIN, Math.min(W_MAX, Math.round(window.innerWidth * 0.4)));
const clampW = (w: number) => Math.min(wMax(), Math.max(W_MIN, Math.round(w)));
const applyW = (w: number) => document.documentElement.style.setProperty("--hcc-ask--Width", `${w}px`);

function useAskWidth() {
  const [width, setWidth] = useState(W_DEFAULT);
  useEffect(() => {
    const fit = () => { const w = clampW(Number(localStorage.getItem(WIDTH_KEY)) || W_DEFAULT); setWidth(w); applyW(w); };
    fit();
    window.addEventListener("resize", fit);
    return () => { window.removeEventListener("resize", fit); document.documentElement.style.removeProperty("--hcc-ask--Width"); };
  }, []);
  const resize = (w: number) => { const n = clampW(w); setWidth(n); applyW(n); localStorage.setItem(WIDTH_KEY, String(n)); };
  return { width, resize };
}

function AskEdge({ width, resize }: ReturnType<typeof useAskWidth>) {
  const [dragging, setDragging] = useState(false);
  const start = useRef({ x: 0, w: 0 });
  const end = () => { setDragging(false); document.body.style.userSelect = ""; };
  return (
    <div role="separator" aria-orientation="vertical" aria-label="Resize Ask" aria-controls="hcc-ask"
      aria-valuenow={width} aria-valuemin={W_MIN} aria-valuemax={W_MAX} tabIndex={0}
      className="hcc-ask-edge" data-active={dragging || undefined}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { x: e.clientX, w: width };
        setDragging(true);
        document.body.style.userSelect = "none";
      }}
      onPointerMove={(e) => { if (dragging) resize(start.current.w + start.current.x - e.clientX); }}
      onPointerUp={end} onPointerCancel={end} onDoubleClick={() => resize(W_DEFAULT)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 64 : 16;
        if (e.key === "ArrowLeft") resize(width + step);
        else if (e.key === "ArrowRight") resize(width - step);
        else if (e.key === "Home") resize(W_MIN);
        else if (e.key === "End") resize(wMax());
        else return;
        e.preventDefault();
      }}>
      <span className="hcc-ask-grip" aria-hidden><i /><i /><i /></span>
    </div>
  );
}

function AskPanel({ closing }: { closing: boolean }) {
  const pathname = usePathname() ?? "/";
  const { r } = routePage(pathname);
  const base = [r.title, r.wsName];
  const [removed, setRemoved] = useState<string[]>([]);
  const context = base.filter((c) => !removed.includes(c));
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState<{ q: string; context: string[] }[]>([]);
  const [more, setMore] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const width = useAskWidth();
  useEffect(() => { setRemoved([]); }, [pathname]);

  useEffect(() => { if (document.activeElement?.closest(".pfs-ask")) ref.current?.focus(); }, []);

  const body = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = body.current; if (el && asked.length) el.scrollTop = el.scrollHeight; }, [asked.length]);
  const send = (text: string) => { const t = text.trim(); if (!t) return; setAsked((a) => [...a, { q: t, context }]); setQ(""); };
  const refocus = () => window.setTimeout(() => ref.current?.focus(), 0);
  const close = () => {
    shell.setAsk(false);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".hcc-shell-ctx .pfs-ask, .pfs-ask")?.focus());
  };
  return (
    <aside className="hcc-ask hcc-ask-col" aria-label="Ask Red Hat" id="hcc-ask" data-closing={closing || undefined} inert={closing || undefined}
      onKeyDown={(e) => { if (e.key === "Escape" && !e.defaultPrevented && !(e.target as HTMLElement).closest("[role=menu]")) { e.preventDefault(); close(); } }}>
      <AskEdge {...width} />
      <div className="hcc-ask-card">
        <div className="hcc-ask-head">
          <RhUiAiExperienceIcon className="hcc-ask-mark" />
          <h2 className="hcc-ask-title">Ask</h2>
          <Dropdown isOpen={more} onOpenChange={setMore} popperProps={{ appendTo: () => document.body, position: "start" }}
            onSelect={() => setMore(false)}
            toggle={(t) => <MenuToggle ref={t} variant="plain" className="hcc-ask-iconbtn" aria-label="More options" isExpanded={more} onClick={() => setMore(!more)}><EllipsisHIcon /></MenuToggle>}>
            <DropdownList>
              <DropdownItem onClick={() => { setAsked([]); setQ(""); setRemoved([]); refocus(); }}>New chat</DropdownItem>
              <DropdownItem isDisabled={!asked.length} onClick={() => { setAsked([]); refocus(); }}>Clear conversation</DropdownItem>
            </DropdownList>
          </Dropdown>
          <Button variant="plain" className="hcc-ask-iconbtn pf-v6-u-ml-auto" icon={<SidebarCloseIcon className="hcc-ask-mirror" />}
            aria-label="Close Ask" aria-keyshortcuts="Control+J Meta+J" onClick={close} />
        </div>
        <div className="hcc-ask-body" aria-live="polite" ref={body}>
          {asked.length === 0 ? (
            <div className="hcc-ask-empty">
              <RhUiAiExperienceIcon />
              <p>Ask about your systems, recommendations and changes, or what to fix first.</p>
            </div>
          ) : (
            <ul className="hcc-ask-thread">
              {asked.map((a, i) => (
                <li key={i}>
                  <p className="hcc-ask-you">{a.q}</p>
                  <p className="hcc-ask-reply">Answers appear here{a.context.length ? `, using ${a.context.join(" and ")}` : ""}. This copy doesn&apos;t reach the assistant.</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="hcc-ask-foot">
          {asked.length === 0 && (
            <div className="hcc-ask-suggest" role="group" aria-label="Suggested questions">
              {SUGGESTIONS.map((s) => <Label key={s} variant="outline" isCompact className="hcc-ask-chip-q" onClick={() => send(s)}>{s}</Label>)}
            </div>
          )}
          <form className="hcc-ask-composer" onSubmit={(e) => { e.preventDefault(); send(q); }} onClick={(e) => { if (e.target === e.currentTarget) ref.current?.focus(); }}>
            {context.length > 0 && (
              <LabelGroup numLabels={4} aria-label="Context" className="hcc-ask-context">
                {context.map((c) => <Label key={c} isCompact className="hcc-ask-chip" onClose={() => setRemoved((x) => [...x, c])} closeBtnAriaLabel={`Remove ${c} from context`}>{c}</Label>)}
              </LabelGroup>
            )}
            <TextArea ref={ref} aria-label="Message" placeholder="Ask anything or @ to add context" value={q} onChange={(_e, v) => setQ(v)} autoResize resizeOrientation="none" rows={1}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(q); } }} />
            <div className="hcc-ask-tools">
              <Button variant="plain" className="hcc-ask-iconbtn hcc-ask-outlined" icon={<PlusIcon />} aria-label="Add context" />
              <Button variant="plain" className="hcc-ask-iconbtn" icon={<PaperclipIcon />} aria-label="Attach files" />
              <Button variant="primary" type="submit" icon={<ArrowUpIcon />} aria-label="Send" isAriaDisabled={!q.trim()} className="hcc-ask-send pf-v6-u-ml-auto" />
            </div>
          </form>
        </div>
      </div>
    </aside>
  );
}

export function AskDock() {
  const { askOpen } = useShell();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [shown, setShown] = useState(askOpen);
  useEffect(() => { setHost(document.querySelector<HTMLElement>(".pf-v6-c-page")); }, []);
  useEffect(() => {
    if (askOpen) { setShown(true); return; }
    const exit = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pf-t--global--motion--duration--md")) || 0;
    const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : exit * (exit < 10 ? 1000 : 1);
    const t = window.setTimeout(() => setShown(false), ms);
    return () => window.clearTimeout(t);
  }, [askOpen]);
  useEffect(() => {
    const html = document.documentElement;
    if (shown) html.dataset.ask = "open"; else delete html.dataset.ask;
    return () => { delete html.dataset.ask; };
  }, [shown]);
  if (!shown) return null;
  return host ? createPortal(<AskPanel closing={!askOpen} />, host) : null;
}
