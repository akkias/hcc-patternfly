"use client";

import "./frames.css";
import { ArrowUpRight, BookOpen, CalendarCheck, CircleHelp, Keyboard, List, Monitor, Rocket, Sparkles } from "@shared/icons";
import { Keys } from "@shared/Keys";
import { KEYS } from "@shared/shortcuts";
import { NavMenu, NavMenuItem, NavMenuRule } from "@shared/nav/ConsoleSidebar";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/ui/popover";
import { quietFocus } from "@shared/motion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@shared/ui/tooltip";

export function ToolButton({ icon, label, tip, badge, text, rise = 0, className, ...rest }: {
  icon: React.ReactNode; label: string; tip?: React.ReactNode; badge?: string | number | null;

  text?: string;

  rise?: number;
} & Omit<React.ComponentProps<"button">, "children" | "type">) {
  return (
    <Tooltip>
      <TooltipTrigger asChild onFocus={quietFocus}>
        <button type="button" aria-label={label} {...rest} className={className ? `fr-tool ${className}` : "fr-tool"}>
          {icon}
          {text && <span aria-hidden className="fr-tool-text">{text}</span>}
          {badge != null && badge !== "" && <span key={rise} aria-hidden className={rise > 0 ? "fr-tool-badge t-badge" : "fr-tool-badge"}>{badge}</span>}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{tip ?? label}</TooltipContent>
    </Tooltip>
  );
}

export type FreezeInfo = { start: number; end: number; reference: string; title: string };

export type HelpProps = {

  guideHref: string; guideCurrent?: boolean;
  guide?: { done: number; total: number };

  onAsk?: () => void;
  onShortcuts: () => void;
  onNavigate?: () => void;
};

export const HELP_LINKS = [
  { label: "Documentation", href: "https://docs.redhat.com/en/documentation/red_hat_hybrid_cloud_console", icon: BookOpen },
  { label: "Support cases", href: "https://access.redhat.com/support/cases", icon: CircleHelp },
  { label: "Service status", href: "https://status.redhat.com", icon: Monitor },
  { label: "API catalog", href: "https://developers.redhat.com/api-catalog", icon: List },
] as const;

export function HelpItems({ guideHref, guideCurrent, guide, onAsk, onShortcuts, onNavigate }: HelpProps) {
  return (
    <>
      <NavMenuItem icon={<Rocket />} label="Get started" href={guideHref} current={guideCurrent} onNavigate={onNavigate}
        note={guide ? (guide.done === guide.total ? "All steps done" : `${guide.done} of ${guide.total} steps done`) : undefined} />
      {onAsk && <NavMenuItem icon={<Sparkles />} label="Ask Red Hat" keys={KEYS.ask} onClick={onAsk} />}
      <NavMenuItem icon={<Keyboard />} label="Keyboard shortcuts" keys={KEYS.shortcuts} onClick={onShortcuts} />
      <NavMenuRule />
      {HELP_LINKS.map((h) => (
        <NavMenuItem key={h.href} icon={<h.icon />} label={h.label} note="Opens in a new tab" end={<ArrowUpRight aria-hidden />}
          onClick={() => window.open(h.href, "_blank", "noopener,noreferrer")} />
      ))}
    </>
  );
}

export function HelpButton(p: HelpProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="fr-tool-wrap">
          <NavMenu label="Help" align="end" className="fr-tool" trigger={<CircleHelp />}>
            {() => <HelpItems {...p} />}
          </NavMenu>
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom">Help</TooltipContent>
    </Tooltip>
  );
}

export function HelpRow({ rail, inline, ...p }: HelpProps & { rail?: boolean; inline?: boolean }) {
  return (
    <NavMenu place="up" rail={rail} inline={inline} label="Help" className="sn-row sn-help" title={rail ? "Help" : undefined}
      trigger={<><CircleHelp /><span className="sn-label">Help</span></>}>
      {() => <HelpItems {...p} />}
    </NavMenu>
  );
}

const freezeTime = (t: number) => new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(t);

export function freezeLeft(f: FreezeInfo, now: number) {
  const active = f.start <= now;
  const ms = active ? f.end - now : f.start - now;
  const left = ms < 3_600_000 ? `${Math.max(1, Math.round(ms / 60_000))} min` : `${Math.round(ms / 3_600_000)} h`;
  return { active, left, from: freezeTime(f.start), to: freezeTime(f.end) };
}

const shortLeft = (left: string) => {
  const [n, unit] = left.split(" ");
  return unit === "min" ? `${n}m` : Number(n) > 72 ? `${Math.round(Number(n) / 24)}d` : `${n}h`;
};

export function FreezeChip({ freeze: f, now }: { freeze: FreezeInfo | null | undefined; now: number }) {
  if (!f) return null;
  const { active, left, from, to } = freezeLeft(f, now);
  const words = active ? `Change freeze · ${left} left` : `Change freeze in ${left}`;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <ToolButton data-freeze data-active={active || undefined} icon={<CalendarCheck />} label={words} text={active ? `Freeze · ${shortLeft(left)} left` : `Freeze in ${shortLeft(left)}`} tip={<>{words} · {from} to {to} UTC</>} />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 text-sm">
        <p className="ident text-xs text-muted-foreground [overflow-wrap:anywhere]">{f.reference}</p>
        <p className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">{f.title}</p>
        <p className="mt-1 text-muted-foreground">
          {from} to {to} UTC. {active ? "Changes to this workspace need an emergency approval." : "Remediation you start now is checked against this window before it runs."}
        </p>
      </PopoverContent>
    </Popover>
  );
}

export function AskButton({ open, onToggle, id = "ask-trigger" }: { open: boolean; onToggle: () => void; id?: string }) {
  return (
    <ToolButton id={id} data-ask icon={<Sparkles />} label="Ask Red Hat" tip={<>Ask Red Hat <Keys keys={KEYS.ask} /></>}
      aria-pressed={open} aria-controls={open ? "assistant" : undefined} aria-keyshortcuts="Control+J Meta+J" onClick={onToggle} />
  );
}

export function AccountButton({ name, initials, ...rest }: { name: string; initials: string } & Omit<React.ComponentProps<"button">, "children" | "type">) {
  return (
    <button type="button" {...rest} className="fr-avatar-btn" aria-label={`Account: ${name}`}>
      <span className="fr-avatar" aria-hidden>{initials}</span>
    </button>
  );
}

export function ToolCluster({ tasks, freeze, search, bell, ask, help, account }: {

  tasks?: React.ReactNode;
  freeze?: { freeze: FreezeInfo | null | undefined; now: number };

  search?: React.ReactNode;

  bell: React.ReactNode;
  ask?: { open: boolean; onToggle: () => void; id?: string };
  help?: HelpProps;

  account?: React.ReactNode;
}) {
  return (
    <div className="fr-tools" data-tools>
      {tasks}
      {freeze && <FreezeChip {...freeze} />}
      {search}
      {bell}
      {ask && <AskButton {...ask} />}
      {help && <HelpButton {...help} />}
      {account && (
        <Tooltip>
          <TooltipTrigger asChild><span className="fr-tool-wrap">{account}</span></TooltipTrigger>
          <TooltipContent side="bottom">Your account</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
