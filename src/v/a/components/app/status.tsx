import { CheckCircle, CircleHelp, Info, WarningCircleSolid, WarningTriangleSolid } from "@a/components/icons";
import { ModerateIcon } from "@shared/severity-moderate";
import { STATUS } from "@shared/severity";
import type { Health, Severity } from "@a/data/types";
import { cn } from "@a/lib/utils";
import { Lbl } from "@shared/pf/Lbl";

const SEV = {
  critical: { label: "Critical", Icon: WarningCircleSolid, tone: "sev-critical", chip: "bg-danger-subtle text-danger" },
  important: { label: "Important", Icon: WarningTriangleSolid, tone: "sev-important", chip: "bg-warning-subtle text-warning" },
  moderate: { label: "Moderate", Icon: ModerateIcon, tone: "sev-moderate", chip: "bg-secondary text-secondary-foreground" },
  low: { label: "Low", Icon: Info, tone: "sev-low", chip: "bg-secondary text-muted-foreground" },
  info: { label: "Info", Icon: Info, tone: "text-muted-foreground", chip: "bg-secondary text-muted-foreground" },
} as const;

const HEALTH = {
  healthy: { label: "Healthy", Icon: CheckCircle, tone: "text-(--status-healthy)", chip: "bg-success-subtle text-success" },
  warning: { label: "Warning", Icon: WarningTriangleSolid, tone: STATUS.warning.text, chip: "bg-warning-subtle text-warning" },
  degraded: { label: "Degraded", Icon: WarningCircleSolid, tone: STATUS.degraded.text, chip: "bg-danger-subtle text-danger" },
  unknown: { label: "Unknown", Icon: CircleHelp, tone: "text-muted-foreground", chip: "bg-secondary text-muted-foreground" },
} as const;

const chip = "inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-medium whitespace-nowrap [&_svg]:size-3";

export function SeverityIcon({ severity, className }: { severity: Severity | "info"; className?: string }) {
  const s = SEV[severity];
  return <s.Icon className={cn("size-4 shrink-0", s.tone, className)} aria-label={s.label} role="img" />;
}

export function HealthIcon({ health, className }: { health: Health; className?: string }) {
  const h = HEALTH[health];
  return <h.Icon className={cn("size-4 shrink-0", h.tone, className)} aria-label={h.label} role="img" />;
}

export const severityLabel = (s: Severity | "info") => SEV[s].label;

const DOT = { ok: STATUS.healthy.bg, warn: STATUS.warning.bg, bad: STATUS.degraded.bg, failed: STATUS.failed.bg, info: "bg-(--pf-t--global--color--brand--default)", off: "bg-muted-foreground" } as const;

const MARK = {
  ok: { Icon: CheckCircle, text: "text-(--status-healthy)" },
  warn: { Icon: WarningTriangleSolid, text: "text-(--status-important)" },
  bad: { Icon: WarningCircleSolid, text: "text-(--status-critical)" },
  failed: { Icon: WarningCircleSolid, text: "text-(--status-critical)" },
  info: { Icon: Info, text: "text-(--status-running)" },
  off: { Icon: CircleHelp, text: "text-(--status-neutral)" },
} as const;
export function StatusDot({ tone, children, className }: { tone: keyof typeof DOT; children: React.ReactNode; className?: string }) {
  const m = MARK[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", m.text, className)}>
      <m.Icon aria-hidden="true" className="size-4 shrink-0" />
      {children}
    </span>
  );
}
const HEALTH_TONE = { healthy: "ok", warning: "warn", degraded: "bad", unknown: "off" } as const;

export function SeverityBadge({ severity, className }: { severity: Severity | "info"; className?: string }) {
  const s = SEV[severity];
  return (
    <Lbl tone={severity} icon={<s.Icon aria-hidden="true" />} className={cn("shrink-0", className)}>{s.label}</Lbl>
  );
}
export const SeverityTint = SeverityBadge;

export function HealthLabel({ health, className }: { health: Health; className?: string }) {
  return <StatusDot tone={HEALTH_TONE[health]} className={className}>{HEALTH[health].label}</StatusDot>;
}
