export type WorkspaceId = "production" | "staging" | "retail-edge-apac" | "stress" | "one";
export type ServiceId =
  | "rhel"
  | "openshift"
  | "ansible"
  | "acs"
  | "subscriptions"
  | "iam"
  | "console-settings"
  | "image-builder"
  | "cost-management"
  | "ansible-lightspeed"
  | "edge-manager"
  | "quay"
  | "openshift-ai";

export type IconName =
  | "server"
  | "cube"
  | "flash"
  | "shield"
  | "stats"
  | "key"
  | "settings"
  | "packages"
  | "wallet"
  | "code"
  | "antenna"
  | "database"
  | "cpu"
  | "home"
  | "grid"
  | "activity"
  | "page"
  | "tools"
  | "group"
  | "network"
  | "book"
  | "journal"
  | "calendar"
  | "bell"
  | "rocket";

export type ServiceCategory = "Platforms" | "Automation" | "Security" | "Management" | "Identity & settings";

export interface NavLeaf {
  kind: "link";
  id: string;
  label: string;

  path: string;
  icon?: IconName;

  keywords?: string[];
}
export interface NavGroup {
  kind: "group";
  id: string;
  label: string;
  icon?: IconName;
  children: NavNode[];
}
export type NavNode = NavLeaf | NavGroup;

export interface Service {
  id: ServiceId;
  name: string;
  shortName: string;
  description: string;
  category: ServiceCategory;
  icon: IconName;
  nav: NavNode[];

  built: boolean;
}

export interface Workspace {
  id: WorkspaceId;
  name: string;
  description: string;
  readOnly?: boolean;
}

export type Severity = "critical" | "important" | "moderate" | "low";
export type Health = "healthy" | "warning" | "degraded" | "unknown";

export interface RhelSystem {
  id: string;
  workspace: WorkspaceId;
  hostname: string;
  os: string;
  role: string;
  lastSeen: string;
  tags: string[];

  clusterId?: string;
  ipv4: string;
}

export interface ClusterNode {
  name: string;
  role: "control-plane" | "worker" | "infra";
  os: string;
  status: "Ready" | "NotReady";

  systemId?: string;
}

export interface Cluster {
  id: string;
  workspace: WorkspaceId;
  name: string;
  displayName: string;
  type: "OCP" | "ROSA" | "ARO";
  version: string;
  provider: string;
  region: string;
  health: Health;
  healthReason?: string;
  nodes: ClusterNode[];
  cpuUsedPct: number;
  memUsedPct: number;
  updatedAt: string;
}

export interface Finding {
  id: string;
  workspace: WorkspaceId;
  service: "rhel" | "openshift";
  title: string;
  severity: Severity;
  category: "Availability" | "Security" | "Stability" | "Performance";
  summary: string;
  why: string;
  resolution: string;
  affectedSystemIds: string[];

  newlyAffectedSystemIds: string[];
  relatedClusterIds: string[];
  relatedCveIds: string[];
  firstSeen: string;
  updatedAt: string;
  rebootRequired: boolean;
  playbook: boolean;
}

export interface Cve {
  id: string;
  title: string;
  severity: Severity;
  cvss: number;
  published: string;

  rhelSystems: Partial<Record<WorkspaceId, string[]>>;
  clusters: Partial<Record<WorkspaceId, string[]>>;
}

export interface JobRun {
  id: string;
  workspace: WorkspaceId;
  number: number;
  template: string;
  status: "successful" | "failed" | "running";
  startedAt: string;
  durationSec: number;
  inventory: string;
  failedHost?: string;
  message?: string;
}

export interface ConsoleNotification {
  id: string;
  workspace: WorkspaceId;
  service: ServiceId;
  title: string;
  body: string;
  severity: Severity | "info";
  at: string;
  href: string;
  live?: boolean;
}

export type AttentionStatus = "new" | "acknowledged" | "resolved";

export interface AttentionItem {
  id: string;
  workspace: WorkspaceId;
  service: ServiceId;
  severity: Severity;
  title: string;
  changed: string;
  why: string;
  updatedAt: string;
  action: { label: string; href: string };
  resource: { kind: string; label: string };
  live?: boolean;
}

export interface RecentEntry {
  href: string;
  title: string;
  kind: string;
  service: ServiceId | null;
  at: number;
}
