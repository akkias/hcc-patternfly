import type { AttentionItem, Cluster, ConsoleNotification, Cve, Finding, JobRun, RhelSystem, Workspace } from "@a/data/types";

export const STRESS_ENABLED = false;
export const STRESS_WORKSPACES: Workspace[] = [];
export const STRESS_SYSTEMS: RhelSystem[] = [];
export const STRESS_CLUSTERS: Cluster[] = [];
export const STRESS_FINDINGS: Finding[] = [];
export const STRESS_CVES: Cve[] = [];
export const STRESS_JOBS: JobRun[] = [];
export const STRESS_NOTIFICATIONS: ConsoleNotification[] = [];
export const STRESS_ATTENTION: AttentionItem[] = [];
