import type { KitFill } from "./kit/kit";

export const SEVERITY_ORDER = ["critical", "important", "moderate", "low"] as const;
export type SeverityLevel = (typeof SEVERITY_ORDER)[number];

interface Mark { label: string; fill: KitFill; bg: string; text: string }

export const SEVERITY: Record<SeverityLevel, Mark> = {
  critical: { label: "Critical", fill: "critical", bg: "bg-sev-critical", text: "text-sev-critical" },
  important: { label: "Important", fill: "important", bg: "bg-sev-important", text: "text-sev-important" },
  moderate: { label: "Moderate", fill: "moderate", bg: "bg-sev-moderate", text: "text-sev-moderate" },
  low: { label: "Low", fill: "low", bg: "bg-sev-low", text: "text-sev-low" },
};

const isSeverity = (s: string): s is SeverityLevel => s in SEVERITY;

export const severityMark = (s: string | null | undefined): Mark => (s && isSeverity(s) ? SEVERITY[s] : SEVERITY.low);
export const severityFill = (s: string | null | undefined): KitFill => severityMark(s).fill;
export const severityBg = (s: string | null | undefined): string => severityMark(s).bg;
export const severityText = (s: string | null | undefined): string => severityMark(s).text;

export const sevSegment = (s: SeverityLevel, value: number, label: string = s) => ({ label, value, tone: SEVERITY[s].fill });

export type StatusKind = "healthy" | "warning" | "degraded" | "unknown" | "successful" | "failed" | "running";

export const STATUS: Record<StatusKind, Mark> = {

  healthy: { label: "Healthy", fill: "quiet", bg: "bg-(--status-healthy)", text: "text-(--status-healthy)" },
  successful: { label: "Successful", fill: "quiet", bg: "bg-(--status-healthy)", text: "text-(--status-healthy)" },
  warning: { label: "Warning", fill: "warning", bg: "bg-status-warning", text: "text-icon-warning" },
  degraded: { label: "Degraded", fill: "critical", bg: "bg-sev-critical", text: "text-sev-critical" },
  failed: { label: "Failed", fill: "critical", bg: "bg-(--status-critical)", text: "text-(--status-critical)" },
  running: { label: "Running", fill: "brand", bg: "bg-primary", text: "text-primary" },
  unknown: { label: "Unknown", fill: "hollow", bg: "bg-transparent ring-1 ring-inset ring-nonstatus-gray-strong", text: "text-muted-foreground" },
};

export const statusFill = (s: StatusKind): KitFill => STATUS[s].fill;
export const statusBg = (s: StatusKind): string => STATUS[s].bg;

export const statusSegment = (s: StatusKind, value: number, label: string = s) => ({ label, value, tone: STATUS[s].fill });

export const NO_DATA = "No data";

export function usagePct(health: string, pct: number): number | null {
  return health === "unknown" || !Number.isFinite(pct) ? null : pct;
}

export const usageText = (health: string, pct: number): string => {
  const v = usagePct(health, pct);
  return v === null ? NO_DATA : `${Math.round(v)}%`;
};
