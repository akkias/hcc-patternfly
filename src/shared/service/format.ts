const NF = new Intl.NumberFormat("en-US");

export function durationText(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "—";
  const s = Math.floor(sec);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return s % 60 ? `${m} min ${s % 60} s` : `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
  const d = Math.floor(h / 24);
  return `${NF.format(d)} days${h % 24 ? ` ${h % 24} h` : ""}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function shortDate(iso: string | number, now?: number) {
  const t = typeof iso === "number" ? iso : Date.parse(iso);
  if (!Number.isFinite(t) || t <= 0) return "Unknown";
  const d = new Date(t);
  const base = `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  return now !== undefined && new Date(now).getUTCFullYear() !== d.getUTCFullYear() ? `${base}, ${d.getUTCFullYear()}` : base;
}

export function shortDateTime(iso: string | number, now?: number) {
  const t = typeof iso === "number" ? iso : Date.parse(iso);
  if (!Number.isFinite(t) || t <= 0) return "Unknown";
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${shortDate(t, now)}, ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
}

export function oneOf<T extends string>(value: string | null | undefined, options: readonly T[]): T | undefined {
  return options.find((o) => o === value);
}

export function affectedText(total: number, fresh = 0, noun = "system") {
  return `${NF.format(total)} ${total === 1 ? noun : `${noun}s`}${fresh > 0 ? ` (${NF.format(fresh)} new)` : ""}`;
}

export const rebootText = (required: boolean) => (required ? "Required" : "Not required");
