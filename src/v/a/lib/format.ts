import { FIXTURE_NOW } from "@a/data/seed/clock";

export function relTime(iso: string | number, now = FIXTURE_NOW) {
  const t = typeof iso === "number" ? iso : Date.parse(iso);
  if (!Number.isFinite(t) || t <= 0) return "unknown";
  const diff = now - t;
  if (diff < -30_000) {
    const m = Math.round(-diff / 60_000);
    if (m < 60) return `in ${m} min`;
    if (m < 60 * 24) return `in ${Math.floor(m / 60)} h`;
    return `in ${Math.floor(m / (60 * 24))} d`;
  }
  const min = Math.round(Math.max(0, diff) / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  if (d < 60) return `${d} d ago`;
  if (d < 365) return `${Math.floor(d / 30)} mo ago`;
  return `${Math.floor(d / 365)} y ago`;
}

export function absTime(iso: string) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t) || t <= 0) return "Unknown";
  return new Date(iso).toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

export const SEVERITY_RANK = { critical: 0, important: 1, moderate: 2, low: 3 } as const;

const NF = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

export const num = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) ? NF.format(n) : "—");

export function plural(n: number, one: string, many = `${one}s`) {
  return `${num(n)} ${n === 1 ? one : many}`;
}

export function duration(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "—";
  const s = Math.floor(sec);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min${s % 60 ? ` ${s % 60} s` : ""}`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h${m % 60 ? ` ${m % 60} min` : ""}`;
  const d = Math.floor(h / 24);
  return `${num(d)} ${d === 1 ? "day" : "days"}${h % 24 ? ` ${h % 24} h` : ""}`;
}
