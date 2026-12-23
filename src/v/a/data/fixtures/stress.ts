import type { AttentionItem, Cluster, ClusterNode, ConsoleNotification, Cve, Finding, JobRun, RhelSystem, Workspace } from "@a/data/types";
import { ago } from "@a/data/seed/clock";

export const STRESS_ENABLED = process.env.NODE_ENV === "development";

export const STRESS_WORKSPACES: Workspace[] = [
  {
    id: "stress",
    name: "Kundenplattform Zentraleuropa – Produktionsumgebung (Benachrichtigungseinstellungen, schreibgeschützt)",
    description:
      "Worst-case fixture. Paramètres de confidentialité et de sécurité pour l'ensemble des systèmes enregistrés dans la région Europe centrale, y compris les sites pilotes.",
    readOnly: true,
  },
  { id: "one", name: "J", description: "" },
];

const LONG_FQDN = "ip-10-241-118-207.eu-central-1.compute.internal.northwind-industries-holdings.example.com";
const UUID = "9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f";
const LONG_URL = "https://example.com/workspaces/northwind/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved";
const PARAGRAPH =
  "The kernel memory controller leaks per-cgroup slab caches when containers are created and destroyed at a high rate, which is the normal pattern on a busy OpenShift worker. ";
const LONG_TEXT = PARAGRAPH.repeat(12).trim();

const S = (id: string, hostname: string, os: string, role: string, lastSeen: string, ipv4: string, tags: string[] = [], clusterId?: string): RhelSystem => ({
  id,
  workspace: "stress",
  hostname,
  os,
  role,
  lastSeen,
  ipv4,
  tags,
  clusterId,
});

const TWELVE_TAGS = ["web", "dmz", "pci", "db", "ocp", "legacy", "q3", "urgent", "needs-review", "eu-central", "tier-1", "customer-feedback-from-enterprise-onboarding"];

const HEAD_SYSTEMS: RhelSystem[] = [
  S("sys-x01", LONG_FQDN, "Red Hat Enterprise Linux 9.4 for SAP Solutions (Update Services for SAP Solutions)", "Primary PostgreSQL 16 with Patroni, pgBouncer and logical replication to the reporting warehouse", ago(0), "2001:0db8:85a3:0000:0000:8a2e:0370:7334", TWELVE_TAGS),
  S("sys-x02", "a", "RHEL 9.4", "", ago(-30), "", []),
  S("sys-x03", "web01", "RHEL 8.10", "Web frontend", ago(60 * 24 * 12), "10.99.0.3", ["web"]),
  S("sys-x04", "web01", "RHEL 8.10", "Web frontend", ago(60 * 24 * 30 * 11), "10.99.0.4", ["web"]),
  S("sys-x05", "データベース-東京-01", "RHEL 9.2", "データベース プライマリ", ago(60 * 24 * 365 * 3), "10.99.0.5", ["db"]),
  S("sys-x06", "خادم-الرياض-01", "RHEL 9.2", "خادم الويب الرئيسي", "1970-01-01T00:00:00.000Z", "10.99.0.6", ["web"]),
  S("sys-x07", "🦊-build-agent", "RHEL 9.5", "Đặng Thị Ngọc Hân's build agent", ago(1), "10.99.0.7", ["ci"]),
  S("sys-x08", "<script>alert(1)</script>", "RHEL 9.4 &amp; **bold**", "Line one\nLine two", ago(59), "10.99.0.8", ["customer-feedback-from-enterprise-onboarding"]),
  S("sys-x09", UUID, "RHEL 9.4", "Benachrichtigungseinstellungen", ago(60), "10.99.0.9", ["ocp", "worker"], "cl-x-long"),
  S("sys-x10", "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC", "RHEL 7.9 (Extended Life Cycle Support Add-On, ends 2028-06-30)", "   ", ago(60 * 24), "10.99.0.10", []),
];

const FLEET: RhelSystem[] = Array.from({ length: 1000 }, (_, i) =>
  S(`sys-x-f${String(i + 1).padStart(4, "0")}`, `edge-store-${String(i + 1).padStart(4, "0")}`, i % 7 === 0 ? "RHEL 8.10" : "RHEL 9.4", "Store edge gateway", ago(3 + (i % 50)), `10.${100 + Math.floor(i / 250)}.${i % 250}.10`, i % 5 === 0 ? ["dmz"] : []),
);

export const STRESS_SYSTEMS: RhelSystem[] = [
  ...HEAD_SYSTEMS,
  ...FLEET,
  { id: "sys-one", workspace: "one", hostname: "solo", os: "RHEL 9.4", role: "Everything", lastSeen: ago(1), ipv4: "10.1.1.1", tags: ["web"] },
];

const node = (name: string, role: ClusterNode["role"], status: ClusterNode["status"] = "Ready", systemId?: string): ClusterNode => ({ name, role, os: "RHCOS 4.18", status, systemId });
const C = (c: Partial<Cluster> & Pick<Cluster, "id" | "name">): Cluster => ({
  workspace: "stress",
  displayName: c.name,
  type: "OCP",
  version: "4.18.2",
  provider: "AWS",
  region: "eu-central-1",
  health: "healthy",
  nodes: [],
  cpuUsedPct: 40,
  memUsedPct: 50,
  updatedAt: ago(5),
  ...c,
});

export const STRESS_CLUSTERS: Cluster[] = [
  C({
    id: "cl-x-long",
    name: "ocp-kundenplattform-zentraleuropa-produktion-frankfurt-rechenzentrum-3-mandant-northwind-industries-holdings",
    version: "4.18.0-0.nightly-2026-11-30-213014",
    provider: "VMware vSphere with NSX-T (customer-managed, air-gapped)",
    region: "Frankfurt am Main, Rechenzentrum 3, Brandabschnitt B",
    health: "degraded",
    healthReason:
      "etcd member cp-kundenplattform-zentraleuropa-1 unhealthy; API latency p99 at 2.4 s; 14 of 120 workers NotReady; ingress certificate expires in 2 days; image registry storage at 97%",
    nodes: [...Array.from({ length: 3 }, (_, i) => node(`cp-kundenplattform-zentraleuropa-${i}`, "control-plane", i === 1 ? "NotReady" : "Ready")), node(UUID, "worker", "Ready", "sys-x09"), ...Array.from({ length: 116 }, (_, i) => node(`worker-${i}`, "worker", i % 9 === 0 ? "NotReady" : "Ready"))],
    cpuUsedPct: 142,
    memUsedPct: 100,
    updatedAt: ago(0),
  }),
  C({ id: "cl-x-a", name: "a", type: "ROSA", health: "warning", healthReason: "", nodes: [node("n", "control-plane")], cpuUsedPct: 0, memUsedPct: 0, updatedAt: ago(-10) }),
  C({ id: "cl-x-empty", name: "aro-no-nodes-yet", type: "ARO", provider: "Azure", region: "", health: "unknown", nodes: [], cpuUsedPct: Number.NaN, memUsedPct: -3, updatedAt: "1970-01-01T00:00:00.000Z" }),
  C({ id: "cl-x-dup1", name: "ocp-prod", health: "healthy", nodes: [node("cp-0", "control-plane")], cpuUsedPct: 33.333333333, memUsedPct: 0.1 + 0.2, updatedAt: ago(60 * 24 * 400) }),
  C({ id: "cl-x-dup2", name: "ocp-prod", health: "healthy", nodes: [node("cp-0", "control-plane")], updatedAt: ago(60 * 24 * 12) }),
  { ...C({ id: "cl-one", name: "only", nodes: [node("cp-0", "control-plane")] }), workspace: "one" },
];

const fleetIds = FLEET.map((s) => s.id);
const F = (f: Partial<Finding> & Pick<Finding, "id" | "title">): Finding => ({
  workspace: "stress",
  service: "rhel",
  severity: "moderate",
  category: "Stability",
  summary: "Short summary.",
  why: "Short reason.",
  resolution: "Short fix.",
  affectedSystemIds: [],
  newlyAffectedSystemIds: [],
  relatedClusterIds: [],
  relatedCveIds: [],
  firstSeen: ago(60 * 24 * 3),
  updatedAt: ago(60),
  rebootRequired: false,
  playbook: false,
  ...f,
});

export const STRESS_FINDINGS: Finding[] = [
  F({
    id: "rec-x-long",
    title:
      "Worker node instability from a kernel memory leak in cgroup v1 accounting when containers are created and destroyed at a high rate on Red Hat Enterprise Linux 8.10 hosts that also act as OpenShift Container Platform worker nodes behind an NSX-T load balancer",
    severity: "important",
    summary: LONG_TEXT,
    why: `Line one of the reason.\nLine two after a newline. See ${LONG_URL}`,
    resolution: `Run: grubby --update-kernel=ALL --args="cgroup.memory=nokmem systemd.unified_cgroup_hierarchy=1 transparent_hugepage=never" && systemctl reboot`,
    affectedSystemIds: ["sys-x01", "sys-x09", ...fleetIds, ...Array.from({ length: 282 }, (_, i) => `sys-x-ghost-${i}`)],
    newlyAffectedSystemIds: ["sys-x09"],
    relatedClusterIds: ["cl-x-long"],
    relatedCveIds: ["CVE-2026-99999"],
    rebootRequired: true,
    playbook: true,
    updatedAt: ago(0),
  }),
  F({ id: "rec-x-short", title: "X", severity: "low", summary: "", why: "", resolution: "", affectedSystemIds: ["sys-x02"], updatedAt: ago(-5) }),
  F({ id: "rec-x-zero", title: "Recommendation that matches no systems any more", severity: "moderate", affectedSystemIds: [], updatedAt: "1970-01-01T00:00:00.000Z" }),
  F({ id: "rec-x-de", title: "Benachrichtigungseinstellungen_fuer_Produktionsumgebung_nicht_konfiguriert_siehe_Betriebshandbuch_Abschnitt_12", severity: "important", category: "Availability", affectedSystemIds: fleetIds.slice(0, 1_000), updatedAt: ago(60 * 24 * 365 * 3) }),
  F({ id: "rec-x-html", title: "<b>Escaping</b> &amp; **markdown** must render as literal text", severity: "low", category: "Security", affectedSystemIds: ["sys-x08"], updatedAt: ago(60 * 24 * 12) }),
  F({ id: "rec-x-dup1", title: "sshd allows password authentication", severity: "moderate", category: "Security", affectedSystemIds: ["sys-x03"] }),
  F({ id: "rec-x-dup2", title: "sshd allows password authentication", severity: "moderate", category: "Security", affectedSystemIds: ["sys-x04"] }),
  { ...F({ id: "rec-one", title: "The only recommendation", severity: "important", affectedSystemIds: ["sys-one"], newlyAffectedSystemIds: ["sys-one"] }), workspace: "one" },
];

export const STRESS_CVES: Cve[] = [
  { id: "CVE-2026-99999", title: "org.apache.logging.log4j:log4j-core-with-jakarta-compatibility-layer: remote code execution through a crafted JNDI lookup in a message pattern", severity: "critical", cvss: 10, published: ago(0), rhelSystems: { stress: ["sys-x01", ...fleetIds, ...Array.from({ length: 283 }, (_, i) => `sys-x-ghost-${i}`)] }, clusters: { stress: ["cl-x-long"] } },
  { id: "CVE-2026-0001", title: "x", severity: "low", cvss: 0, published: ago(-60 * 24), rhelSystems: { stress: ["sys-x02"] }, clusters: {} },
  { id: "CVE-1999-0001", title: "A CVE with no CVSS score yet", severity: "moderate", cvss: Number.NaN, published: "1970-01-01T00:00:00.000Z", rhelSystems: { stress: [] }, clusters: { stress: [] } },
  { id: "CVE-2026-12345678", title: "kernel: use-after-free in netfilter nf_tables when processing batch requests with <script>alert(1)</script> in the chain name", severity: "important", cvss: 7.800000000000001, published: ago(60 * 24 * 365 * 3), rhelSystems: { stress: fleetIds.slice(0, 100) }, clusters: {} },
  { id: "CVE-2026-7777", title: "The only CVE", severity: "important", cvss: 7.5, published: ago(60 * 24), rhelSystems: { one: ["sys-one"] }, clusters: { one: ["cl-one"] } },
];

const J = (j: Partial<JobRun> & Pick<JobRun, "number" | "template">): JobRun => ({
  id: `job-x-${j.number}`,
  workspace: "stress",
  status: "successful",
  startedAt: ago(30),
  durationSec: 240,
  inventory: "all-hosts",
  ...j,
});

export const STRESS_JOBS: JobRun[] = [
  J({
    number: 1_000_000,
    template: "Patch kernel on OpenShift workers (rolling, one availability zone at a time, with pre-flight etcd backup and post-flight smoke tests)",
    status: "failed",
    startedAt: ago(0),
    durationSec: 4_622_400,
    inventory: "kundenplattform-zentraleuropa-produktion-ocp-workers-availability-zone-b",
    failedHost: LONG_FQDN,
    message: `TypeError: Cannot read properties of undefined (reading 'ansible_facts')\n  at /usr/lib/python3.12/site-packages/ansible/executor/task_executor.py:742\nfatal: [${LONG_FQDN}]: UNREACHABLE! => {"changed": false, "msg": "Failed to connect to the host via ssh: ssh: connect to host port 22: Connection timed out", "unreachable": true}`,
  }),
  J({ number: 1, template: "x", status: "running", startedAt: ago(-15), durationSec: 0, inventory: "" }),
  J({ number: 2, template: "Benachrichtigungseinstellungen_synchronisieren_und_validieren", status: "successful", startedAt: "1970-01-01T00:00:00.000Z", durationSec: 1 }),
  J({ number: 99_999, template: "Rotate TLS certificates", status: "failed", startedAt: ago(60 * 24 * 12), durationSec: 59, failedHost: "a", message: "" }),
  J({ number: 100_000, template: "Rotate TLS certificates", status: "successful", startedAt: ago(60 * 24 * 365 * 3), durationSec: 86_400 }),
  { ...J({ number: 7, template: "The only job", status: "failed", durationSec: 61, failedHost: "solo", message: "It failed." }), id: "job-one", workspace: "one" },
];

export const STRESS_NOTIFICATIONS: ConsoleNotification[] = [
  { id: "ntf-x-01", workspace: "stress", service: "rhel", title: `1,284 systems match "${STRESS_FINDINGS[0].title}"`, body: LONG_TEXT, severity: "critical", at: ago(0), href: "/rhel/advisor/recommendations/rec-x-long" },
  { id: "ntf-x-02", workspace: "stress", service: "ansible", title: "x", body: "", severity: "info", at: ago(-20), href: "/ansible/analytics/job-explorer" },
  { id: "ntf-x-03", workspace: "stress", service: "openshift", title: LONG_FQDN, body: LONG_URL, severity: "moderate", at: "1970-01-01T00:00:00.000Z", href: "/openshift/clusters/cl-x-long" },
  ...Array.from({ length: 57 }, (_, i): ConsoleNotification => ({ id: `ntf-x-${i + 4}`, workspace: "stress", service: "rhel", title: `edge-store-${String(i + 1).padStart(4, "0")} stopped checking in`, body: "No upload from the Insights client for 7 days.", severity: "low", at: ago(60 * (i + 2)), href: "/rhel/inventory/systems" })),
  { id: "ntf-one", workspace: "one", service: "rhel", title: "The only notification", body: "One system is affected.", severity: "important", at: ago(4), href: "/rhel/advisor/recommendations/rec-one" },
];

export const STRESS_ATTENTION: AttentionItem[] = [
  {
    id: "att-x-01",
    workspace: "stress",
    service: "openshift",
    severity: "critical",
    title: `${STRESS_CLUSTERS[0].name} is degraded and 14 of 120 workers are NotReady`,
    changed: LONG_TEXT,
    why: `One more etcd failure makes the API read-only. Runbook: ${LONG_URL}`,
    updatedAt: ago(0),
    action: { label: "Benachrichtigungseinstellungen für diesen Cluster öffnen", href: "/openshift/clusters/cl-x-long" },
    resource: { kind: "Cluster", label: STRESS_CLUSTERS[0].name },
  },
  { id: "att-x-02", workspace: "stress", service: "rhel", severity: "low", title: "X", changed: "", why: "", updatedAt: ago(-45), action: { label: "Go", href: "/rhel/advisor/recommendations/rec-x-short" }, resource: { kind: "", label: "" } },
  { id: "att-x-03", workspace: "stress", service: "ansible", severity: "moderate", title: `Job #1,000,000 failed on ${LONG_FQDN}`, changed: STRESS_JOBS[0].message!, why: "Line one.\nLine two.", updatedAt: "1970-01-01T00:00:00.000Z", action: { label: "Open failed jobs", href: "/ansible/analytics/job-explorer?status=failed" }, resource: { kind: "Job run", label: UUID } },
  { id: "att-x-04", workspace: "stress", service: "rhel", severity: "important", title: "<b>Escaping</b> &amp; **markdown** must render as literal text", changed: "Seen on 1 system.", why: "王秀英 reported it. نور الهدى عبد الرحمن confirmed. 👩🏽‍💻", updatedAt: ago(60 * 24 * 365 * 3), action: { label: "Review recommendation", href: "/rhel/advisor/recommendations/rec-x-html" }, resource: { kind: "Recommendation", label: "rec-x-html" } },
  { id: "att-one", workspace: "one", service: "rhel", severity: "important", title: "The only thing that needs attention", changed: "1 system started matching.", why: "It is the only system.", updatedAt: ago(4), action: { label: "Review recommendation", href: "/rhel/advisor/recommendations/rec-one" }, resource: { kind: "Recommendation", label: "rec-one" } },
];
