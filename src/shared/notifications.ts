export const WEEK_MS = 7 * 24 * 3_600_000;

export function sinceLastVisit(away: number, fixtureNow: number): number {
  return fixtureNow - away < WEEK_MS ? fixtureNow - 3 * WEEK_MS : away;
}

type Note = { id: string; title: string; body: string; severity: string; at: string; href: string };

const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const SEV_WORD: Record<string, string> = { critical: "Critical", important: "Important", moderate: "Moderate", low: "Low" };

function reason(body: string) {
  const m = body.match(/^(\d+ of \d+ \w+) above (\d+%) (\w+)$/);
  return m ? `${m[3]} above ${m[2]} on ${m[1]}` : lowerFirst(body.replace(/\.$/, ""));
}

function retitle<T extends Note>(n: T): T {
  const attention = n.title.match(/^(.+) needs attention$/);
  if (attention && n.body.trim()) return { ...n, title: `${attention[1]}: ${reason(n.body)}`, body: "" };
  const affected = n.title.match(/^(.+) is newly affected by an Advisor recommendation$/);
  if (affected) {

    const short = n.body.match(/ from (.+?) in /)?.[1] ?? lowerFirst(n.body);
    const sev = SEV_WORD[n.severity];
    return { ...n, title: `${affected[1]} has a new ${sev ? `${sev} ` : ""}recommendation: ${short}` };
  }
  return n;
}

export function groupNotifications<T extends Note>(list: readonly T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const n of list) {
    const key = `${n.title}\n${n.body}\n${n.href}`;
    const g = groups.get(key);
    if (g) g.push(n); else groups.set(key, [n]);
  }
  const out: T[] = [];
  for (const g of groups.values()) {
    const sorted = [...g].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    const newest = retitle(sorted[0]);
    if (sorted.length === 1) { out.push(newest); continue; }
    const first = sorted[sorted.length - 1];
    out.push({ ...newest, title: `${newest.title} (${sorted.length} times since ${DAY.format(Date.parse(first.at))})` });
  }
  return out;
}
