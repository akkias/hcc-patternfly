export const DAY_MS = 86_400_000;

export const STALE_DAYS = 7;

export const NO_CHECKIN_LABEL = `No check-in for ${STALE_DAYS}+ days`;

export const NO_CHECKIN_PHRASE = `no check-in for ${STALE_DAYS}+ days`;

export const CHECKING_IN_LABEL = `Checking in, last ${STALE_DAYS} days`;

export function isStale(lastSeen: string | number, now: number, days: number = STALE_DAYS) {
  const t = typeof lastSeen === "number" ? lastSeen : Date.parse(lastSeen);
  return now - t > days * DAY_MS;
}

export function staleFilterLabel(days: number) {
  if (days === STALE_DAYS) return NO_CHECKIN_LABEL;
  if (days < 1) return `Not seen in ${Math.round(days * 24)} h`;
  return `Not seen in ${days} ${days === 1 ? "day" : "days"}`;
}

export function lifecycle(os: string): { label: string; tone: "ok" | "warn" | "danger" | "neutral" } {
  const m = /^RHEL (\d+)/.exec(os);
  if (!m) return { label: "Managed by OpenShift", tone: "neutral" };
  const major = Number(m[1]);
  if (major >= 9) return { label: "Full support", tone: "ok" };
  if (major === 8) return { label: "Maintenance", tone: "warn" };
  return { label: "Extended life", tone: "danger" };
}

type Sev = "critical" | "important" | "moderate" | "low";
type HealthKey = "healthy" | "warning" | "degraded" | "unknown";
const SEV_RANK: Record<Sev, number> = { critical: 0, important: 1, moderate: 2, low: 3 };

export interface MSystem { id: string; workspace: string; os: string; lastSeen: string }
export interface MCluster { id: string; workspace: string; version: string; health: HealthKey; displayName: string; healthReason?: string }
export interface MFinding { workspace: string; service: string; severity: Sev; affectedSystemIds: string[]; playbook: boolean; rebootRequired: boolean; firstSeen: string; updatedAt: string }
export interface MJob { workspace: string; status: "successful" | "failed" | "running"; startedAt: string; durationSec: number }
export interface MCve { severity: Sev; cvss: number; rhelSystems: Partial<Record<string, string[]>>; clusters: Partial<Record<string, string[]>> }
export interface MetricsData<S extends MSystem, C extends MCluster, F extends MFinding, J extends MJob, V extends MCve> {
  systems: readonly S[];
  clusters: readonly C[];
  findings: readonly F[];
  jobs: readonly J[];
  cves: readonly V[];
}

const pct = (part: number, whole: number, empty = 100) => (whole ? Math.round((part / whole) * 100) : empty);
const zParts = (v: string) => v.split(".").map(Number);

export function healthTally(clusters: readonly { health: HealthKey }[]) {
  const health: Record<HealthKey, number> = { healthy: 0, warning: 0, degraded: 0, unknown: 0 };
  clusters.forEach((c) => (health[c.health] += 1));
  return health;
}

export function clusterHealthSummary(health: Record<HealthKey, number>) {
  const total = health.healthy + health.warning + health.degraded + health.unknown;
  const needLook = total - health.healthy;
  const breakdown = [
    health.degraded ? `${health.degraded} degraded` : "",
    health.warning ? `${health.warning} warning` : "",
    health.unknown ? `${health.unknown} unknown` : "",
  ].filter(Boolean).join(" · ");
  return {
    total,
    needLook,

    value: `${needLook} of ${total}`,

    note: needLook ? (needLook === 1 ? "needs a look" : "need a look") : "all healthy",

    breakdown,
    tone: (health.degraded ? "danger" : needLook ? "warn" : "ok") as "danger" | "warn" | "ok",
  };
}

export function worstCluster<C extends MCluster>(clusters: readonly C[], ws: string): C | null {
  const order: HealthKey[] = ["degraded", "warning", "unknown"];
  for (const h of order) {
    const c = clusters.find((x) => x.workspace === ws && x.health === h);
    if (c) return c;
  }
  return null;
}

export function clusterQuestion(clusters: readonly MCluster[], ws: string) {
  const c = worstCluster(clusters, ws);
  if (!c) return null;
  return c.health === "degraded" ? `Why is ${c.displayName} degraded?` : c.health === "warning" ? `Why does ${c.displayName} have a warning?` : `Why did ${c.displayName} stop reporting?`;
}

export function jobTally(jobs: readonly MJob[]) {
  const successful = jobs.filter((j) => j.status === "successful").length;
  const failed = jobs.filter((j) => j.status === "failed").length;
  const running = jobs.filter((j) => j.status === "running").length;
  const finished = successful + failed;
  return { runs: jobs.length, successful, failed, running, finished, successPct: finished ? pct(successful, finished) : null };
}

export function runSeconds(j: MJob, now: number) {
  return j.status === "running" ? Math.max(0, Math.round((now - Date.parse(j.startedAt)) / 1000)) : j.durationSec;
}

export function runningFor(j: MJob, now: number) {
  const min = Math.max(0, Math.round((now - Date.parse(j.startedAt)) / 60_000));
  if (min < 1) return "Running for under 1 min";
  if (min < 60) return `Running for ${min} min`;
  const h = Math.floor(min / 60);
  return `Running for ${h} h${min % 60 ? ` ${min % 60} min` : ""}`;
}

export function sortRecommendations<F extends { severity: Sev; affectedSystemIds: string[]; updatedAt: string }>(recs: readonly F[]): F[] {
  return [...recs].sort(
    (a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity] || b.affectedSystemIds.length - a.affectedSystemIds.length || Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  );
}

export const TREND_PTS = {

  checkin: -1,

  upgrades: -7,

  jobs: -2,

  fix: 3,

  supported: 0,
} as const;
export type TrendId = keyof typeof TREND_PTS;

export const lastWeekPct = (now: number, id: TrendId) => now - TREND_PTS[id];

export const YESTERDAY = { openDecisions: -3, atRisk: -1, clustersNeedLook: -1, failedRuns: 1 } as const;
export const yesterday = (now: number, id: keyof typeof YESTERDAY) => Math.max(0, now + YESTERDAY[id]);

export function estateMetrics<S extends MSystem, C extends MCluster, F extends MFinding, J extends MJob, V extends MCve>(d: MetricsData<S, C, F, J, V>, ws: string, now: number) {
  const systems = d.systems.filter((s) => s.workspace === ws);
  const clusters = d.clusters.filter((c) => c.workspace === ws);
  const known = new Set(systems.map((s) => s.id));

  const rhelFindings = d.findings.filter((f) => f.workspace === ws && f.service === "rhel");
  const worst = new Map<string, Sev>();
  const findingCount = new Map<string, number>();
  rhelFindings.forEach((f) =>
    f.affectedSystemIds.forEach((id) => {
      if (!known.has(id)) return;
      const cur = worst.get(id);
      if (!cur || SEV_RANK[f.severity] < SEV_RANK[cur]) worst.set(id, f.severity);
      findingCount.set(id, (findingCount.get(id) ?? 0) + 1);
    }),
  );
  const atRiskBy = { critical: 0, important: 0 };
  worst.forEach((sev) => {
    if (sev === "critical" || sev === "important") atRiskBy[sev] += 1;
  });
  const atRisk = atRiskBy.critical + atRiskBy.important;
  const serious = rhelFindings.filter((f) => f.severity === "critical" || f.severity === "important");
  const hit = (fs: readonly F[]) => new Set(fs.flatMap((f) => f.affectedSystemIds.filter((id) => known.has(id))));
  const fixable = hit(serious.filter((f) => f.playbook)).size;
  const reboot = hit(serious.filter((f) => f.playbook && f.rebootRequired)).size;

  const stale = systems.filter((s) => isStale(s.lastSeen, now));
  const checkedIn = systems.length - stale.length;

  const rhelHosts = systems.filter((s) => lifecycle(s.os).tone !== "neutral");
  const supported = rhelHosts.filter((s) => lifecycle(s.os).tone === "ok").length;

  const newest = new Map<string, number>();
  d.clusters.forEach((c) => {
    const [a, b, z] = zParts(c.version);
    const k = `${a}.${b}`;
    if (!newest.has(k) || newest.get(k)! < z) newest.set(k, z);
  });
  const behind = clusters.filter((c) => {
    const [a, b, z] = zParts(c.version);
    return newest.get(`${a}.${b}`)! > z;
  });
  const health = healthTally(clusters);

  const wsJobs = d.jobs.filter((j) => j.workspace === ws);
  const dayJobs = wsJobs.filter((j) => now - Date.parse(j.startedAt) < DAY_MS);
  const jobsAll = jobTally(wsJobs);
  const jobsDay = jobTally(dayJobs);

  const cves = d.cves.filter((c) => (c.rhelSystems[ws]?.length ?? 0) + (c.clusters[ws]?.length ?? 0) > 0);
  const cveBy: Record<Sev, number> = { critical: 0, important: 0, moderate: 0, low: 0 };
  cves.forEach((c) => (cveBy[c.severity] += 1));
  const topCve = [...cves].sort((a, b) => b.cvss - a.cvss || (b.rhelSystems[ws]?.length ?? 0) - (a.rhelSystems[ws]?.length ?? 0))[0] as V | undefined;

  return {
    systems,
    clusters,

    worst,
    findingCount,
    atRisk,
    atRiskBy,

    exposed: atRisk,
    fixable,
    reboot,
    stale,
    checkedIn,
    checkinPct: pct(checkedIn, systems.length),
    rhelHosts: rhelHosts.length,
    supported,
    behind,
    current: clusters.length - behind.length,
    health,
    needLook: clusters.length - health.healthy,

    jobsAll,

    jobsDay,
    dayJobs,
    cves,
    cveBy,
    topCve,
  };
}

export function sinceMetrics<S extends MSystem, C extends MCluster, F extends MFinding, J extends MJob, V extends MCve>(d: MetricsData<S, C, F, J, V>, ws: string, now: number, since: number, verified: number) {
  const e = estateMetrics(d, ws, now);
  const newRisks = d.findings.filter((f) => f.workspace === ws && Date.parse(f.firstSeen) > since).length;

  const stopped = e.stale.filter((s) => Date.parse(s.lastSeen) > since).length || e.stale.length;
  const failedJobs = d.jobs.filter((j) => j.workspace === ws && j.status === "failed" && Date.parse(j.startedAt) > since).length;

  const fixedSeed = e.systems.length ? Math.round(newRisks * 0.6) + Math.min(3, Math.floor(e.systems.length / 10)) : 0;
  const newSystems = e.systems.length ? Math.max(1, Math.round(e.systems.length * 0.06)) : 0;

  const before = {
    newRisks: Math.round(newRisks * 0.6),
    fixed: Math.round(fixedSeed * 0.75),
    newSystems: Math.round(newSystems * 1.2),
    stopped: Math.max(0, stopped - 2),
    failedJobs: Math.round(failedJobs * 0.7),
  };
  return { newRisks, fixed: fixedSeed + verified, newSystems, stopped, failedJobs, before };
}
