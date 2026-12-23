import type {
  AttentionItem,
  Cluster,
  ClusterNode,
  ConsoleNotification,
  Cve,
  Finding,
  JobRun,
  RhelSystem,
  Severity,
  WorkspaceId,
} from "@a/data/types";
import { ago } from "./clock";

const SHORT_DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261204);
const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
const chance = (p: number) => rand() < p;
function sample<T>(xs: readonly T[], n: number): T[] {
  const copy = [...xs];
  const out: T[] = [];
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
  return out;
}
const pad = (n: number, w = 2) => String(n).padStart(w, "0");

type ClusterSpec = {
  name: string;
  type: Cluster["type"];
  version: string;
  provider: string;
  region: string;
  health: "healthy" | "warning" | "unknown";
  reason?: string;
  workers: number;
  rhelWorkers: number;
};

const CLUSTER_SPECS: Record<"production" | "staging", ClusterSpec[]> = {
  production: [
    { name: "ocp-prod-ams", type: "OCP", version: "4.17.9", provider: "Bare metal", region: "Amsterdam DC3", health: "healthy", workers: 6, rhelWorkers: 3 },
    { name: "ocp-prod-par", type: "OCP", version: "4.17.6", provider: "VMware vSphere", region: "Paris DC1", health: "warning", reason: "Cluster version is two z-streams behind the fleet (4.17.6)", workers: 4, rhelWorkers: 2 },
    { name: "rosa-payments-prod", type: "ROSA", version: "4.17.9", provider: "AWS", region: "eu-central-1", health: "healthy", workers: 6, rhelWorkers: 0 },
    { name: "rosa-checkout-prod", type: "ROSA", version: "4.16.21", provider: "AWS", region: "eu-west-1", health: "healthy", workers: 5, rhelWorkers: 0 },
    { name: "aro-data-prod", type: "ARO", version: "4.16.18", provider: "Azure", region: "westeurope", health: "warning", reason: "2 of 5 workers above 85% memory", workers: 5, rhelWorkers: 0 },
    { name: "aro-ml-prod", type: "ARO", version: "4.17.4", provider: "Azure", region: "northeurope", health: "healthy", workers: 4, rhelWorkers: 0 },
    { name: "ocp-prod-mad", type: "OCP", version: "4.17.9", provider: "Bare metal", region: "Madrid DC1", health: "healthy", workers: 4, rhelWorkers: 3 },
    { name: "ocp-edge-warehouse-01", type: "OCP", version: "4.16.21", provider: "Single-node", region: "Rotterdam warehouse", health: "unknown", reason: "No telemetry for 3 h 10 min", workers: 0, rhelWorkers: 0 },
    { name: "ocp-edge-warehouse-02", type: "OCP", version: "4.16.21", provider: "Single-node", region: "Hamburg warehouse", health: "healthy", workers: 0, rhelWorkers: 0 },
    { name: "rosa-identity-prod", type: "ROSA", version: "4.17.9", provider: "AWS", region: "eu-north-1", health: "healthy", workers: 3, rhelWorkers: 0 },
    { name: "ocp-prod-lis", type: "OCP", version: "4.18.2", provider: "VMware vSphere", region: "Lisbon DC2", health: "healthy", workers: 4, rhelWorkers: 2 },
    { name: "aro-reporting-prod", type: "ARO", version: "4.16.18", provider: "Azure", region: "francecentral", health: "healthy", workers: 3, rhelWorkers: 0 },
  ],
  staging: [
    { name: "ocp-stg-02", type: "OCP", version: "4.18.2", provider: "VMware vSphere", region: "Frankfurt DC2", health: "healthy", workers: 3, rhelWorkers: 2 },
    { name: "rosa-payments-stg", type: "ROSA", version: "4.18.1", provider: "AWS", region: "eu-central-1", health: "healthy", workers: 3, rhelWorkers: 0 },
    { name: "aro-data-stg", type: "ARO", version: "4.17.4", provider: "Azure", region: "westeurope", health: "warning", reason: "Ingress certificate expires in 9 days", workers: 3, rhelWorkers: 0 },
    { name: "ocp-perf-lab", type: "OCP", version: "4.18.2", provider: "Bare metal", region: "Frankfurt DC2", health: "healthy", workers: 6, rhelWorkers: 3 },
  ],
};

type Role = { role: string; prefix: string; tags: string[]; os: readonly string[] };
const ROLES: Role[] = [
  { role: "Web frontend", prefix: "web", tags: ["web", "dmz"], os: ["RHEL 9.4", "RHEL 9.4", "RHEL 9.2"] },
  { role: "API gateway", prefix: "api", tags: ["api", "web"], os: ["RHEL 9.4", "RHEL 9.2"] },
  { role: "PostgreSQL primary", prefix: "pg", tags: ["db", "pci"], os: ["RHEL 9.4", "RHEL 8.10"] },
  { role: "PostgreSQL replica", prefix: "pg", tags: ["db"], os: ["RHEL 9.4", "RHEL 8.10"] },
  { role: "MariaDB", prefix: "mariadb", tags: ["db"], os: ["RHEL 9.2", "RHEL 8.10"] },
  { role: "Redis cache", prefix: "redis", tags: ["cache"], os: ["RHEL 9.4"] },
  { role: "Kafka broker", prefix: "kafka", tags: ["amq", "streaming"], os: ["RHEL 9.4", "RHEL 9.2"] },
  { role: "Elasticsearch data node", prefix: "es", tags: ["logging"], os: ["RHEL 9.2", "RHEL 8.10"] },
  { role: "HAProxy load balancer", prefix: "lb", tags: ["dmz", "web"], os: ["RHEL 9.4", "RHEL 9.2"] },
  { role: "Identity Management replica", prefix: "idm", tags: ["idm", "ldap"], os: ["RHEL 9.4"] },
  { role: "NFS server", prefix: "nfs", tags: ["storage"], os: ["RHEL 8.10", "RHEL 9.2"] },
  { role: "Jenkins agent", prefix: "ci", tags: ["ci"], os: ["RHEL 9.4", "RHEL 9.5"] },
  { role: "GitLab runner", prefix: "runner", tags: ["ci"], os: ["RHEL 9.4", "RHEL 9.5"] },
  { role: "Prometheus", prefix: "mon", tags: ["monitoring"], os: ["RHEL 9.4"] },
  { role: "Log forwarder", prefix: "logfwd", tags: ["logging"], os: ["RHEL 8.10", "RHEL 9.2"] },
  { role: "SAP HANA", prefix: "hana", tags: ["sap", "db"], os: ["RHEL 8.10", "RHEL 9.2"] },
  { role: "Batch worker", prefix: "batch", tags: ["batch"], os: ["RHEL 8.10", "RHEL 9.2", "RHEL 8.8"] },
  { role: "File transfer gateway", prefix: "sftp", tags: ["dmz", "ssh"], os: ["RHEL 8.10", "RHEL 8.8"] },
  { role: "Satellite Capsule", prefix: "capsule", tags: ["satellite"], os: ["RHEL 8.10"] },
  { role: "Mail relay", prefix: "smtp", tags: ["dmz"], os: ["RHEL 9.2"] },
];
const SITES = ["fra", "ams", "dub", "par", "mad", "lis"] as const;

const usedHostnames = new Set<string>();
function hostname(prefix: string, env: "prod" | "stg", site: string) {
  for (let n = 1; ; n++) {
    const h = `${prefix}-${env}-${site}-${pad(n)}`;
    if (!usedHostnames.has(h)) {
      usedHostnames.add(h);
      return h;
    }
  }
}

function seenMin() {
  if (chance(0.06)) return int(60 * 24 * 2, 60 * 24 * 12);
  if (chance(0.15)) return int(90, 60 * 12);
  return int(1, 75);
}

function buildWorkspace(ws: "production" | "staging", count: number, idPrefix: string, subnet: number) {
  const env = ws === "production" ? "prod" : "stg";
  const systems: RhelSystem[] = [];
  const clusters: Cluster[] = [];
  let seq = 1;
  let host = 10;
  const nextId = () => `${idPrefix}${pad(seq++, 3)}`;
  const ip = () => {
    const h = host++;
    return `10.${subnet}.${20 + Math.floor(h / 250)}.${(h % 250) + 2}`;
  };

  for (let i = 0; i < count; i++) {
    const r = pick(ROLES);
    const site = pick(SITES);
    const tags = [...r.tags];
    if (chance(0.12)) tags.push("pci");
    if (chance(0.1)) tags.push("legacy");
    systems.push({
      id: nextId(),
      workspace: ws,
      hostname: hostname(r.prefix, env, site),
      os: pick(r.os),
      role: r.role,
      lastSeen: ago(seenMin()),
      ipv4: ip(),
      tags: [...new Set(tags)],
    });
  }

  CLUSTER_SPECS[ws].forEach((spec, ci) => {
    const id = `cl-${spec.name}`;
    const short = spec.name.replace(/^(ocp|rosa|aro)-/, "").replace(/-prod$|-stg$/, "");
    const sno = spec.provider === "Single-node";
    const nodes: ClusterNode[] = [];
    const cpCount = sno ? 1 : 3;
    for (let n = 0; n < cpCount; n++) {
      nodes.push({ name: `cp-${short}-${n}`, role: "control-plane", os: `RHCOS ${spec.version.slice(0, 4)}`, status: "Ready" });
    }
    for (let n = 0; n < spec.workers - spec.rhelWorkers; n++) {
      nodes.push({ name: `worker-${short}-${n}`, role: "worker", os: `RHCOS ${spec.version.slice(0, 4)}`, status: "Ready" });
    }
    for (let n = 0; n < spec.rhelWorkers; n++) {
      const s: RhelSystem = {
        id: nextId(),
        workspace: ws,
        hostname: hostname(`ocpw-${short}`, env, "w"),
        os: pick(["RHEL 9.4", "RHEL 9.2"]),
        role: "OpenShift worker",
        lastSeen: ago(int(2, 15)),
        ipv4: ip(),
        tags: ["ocp", "worker"],
        clusterId: id,
      };
      systems.push(s);
      nodes.push({ name: s.hostname, role: "worker", os: s.os, status: "Ready", systemId: s.id });
    }
    if (spec.health === "unknown") nodes.forEach((n) => (n.status = "NotReady"));
    clusters.push({
      id,
      workspace: ws,
      name: spec.name,
      displayName: spec.name,
      type: spec.type,
      version: spec.version,
      provider: spec.provider,
      region: spec.region,
      health: spec.health,
      healthReason: spec.reason,
      nodes,
      cpuUsedPct: spec.health === "unknown" ? 0 : int(18, 78),
      memUsedPct: spec.health === "warning" ? int(84, 91) : spec.health === "unknown" ? 0 : int(25, 76),
      updatedAt: ago(spec.health === "unknown" ? 190 : int(2, 30) + ci),
    });
  });

  return { systems, clusters };
}

const prod = buildWorkspace("production", 140, "sys-p", 21);
const stg = buildWorkspace("staging", 55, "sys-s", 41);

export const MORE_SYSTEMS: RhelSystem[] = [...prod.systems, ...stg.systems];
export const MORE_CLUSTERS: Cluster[] = [...prod.clusters, ...stg.clusters];

type Rule = {
  slug: string;
  title: string;
  severity: Exclude<Severity, "critical">;
  category: Finding["category"];
  summary: string;
  why: string;
  resolution: string;
  reboot: boolean;
  playbook: boolean;

  match?: (s: RhelSystem) => boolean;
};

const isOld = (s: RhelSystem) => s.os.startsWith("RHEL 8");
const has = (tag: string) => (s: RhelSystem) => s.tags.includes(tag);

const RULES: Rule[] = [
  { slug: "tuned-profile", title: "Database hosts are not using the throughput-performance tuned profile", severity: "low", category: "Performance", summary: "tuned is running the balanced profile, which lets CPUs enter deep C-states between queries.", why: "Query latency rises under bursty load when cores have to wake up.", resolution: "Run tuned-adm profile throughput-performance.", reboot: false, playbook: true, match: has("db") },
  { slug: "thp-db", title: "Transparent huge pages are enabled on database hosts", severity: "moderate", category: "Performance", summary: "THP is set to always. Databases see latency spikes when khugepaged compacts memory.", why: "The affected hosts run PostgreSQL, MariaDB or SAP HANA.", resolution: "Set transparent_hugepage=never on the kernel command line, or use a tuned profile that disables it.", reboot: true, playbook: true, match: has("db") },
  { slug: "fapolicyd", title: "fapolicyd is not running on PCI-scoped hosts", severity: "important", category: "Security", summary: "The application allow-list daemon is installed but disabled.", why: "PCI DSS 5.2 expects anti-malware controls on in-scope systems.", resolution: "Enable and start fapolicyd, then load the trust database.", reboot: false, playbook: true, match: has("pci") },
  { slug: "rsyslog-tls", title: "Remote logging is sent without TLS", severity: "moderate", category: "Security", summary: "rsyslog forwards to the central collector over plain TCP 514.", why: "Logs from these hosts cross network segments in clear text.", resolution: "Configure the gtls driver and forward to port 6514.", reboot: false, playbook: true },
  { slug: "var-log-full", title: "/var/log is above 90% full", severity: "moderate", category: "Availability", summary: "journald and application logs are filling /var/log faster than logrotate removes them.", why: "When /var/log fills, services that log synchronously stop responding.", resolution: "Set SystemMaxUse in journald.conf and add size-based rotation for the noisy logs.", reboot: false, playbook: false },
  { slug: "kernel-panic-oom", title: "System panicked after an out-of-memory condition", severity: "important", category: "Stability", summary: "vm.panic_on_oom=1 makes the kernel panic instead of killing a process when memory runs out.", why: "A single runaway process reboots the whole host.", resolution: "Set vm.panic_on_oom=0 unless a cluster manager relies on fencing.", reboot: false, playbook: true },
  { slug: "insecure-ciphers", title: "System-wide crypto policy is set to LEGACY", severity: "important", category: "Security", summary: "update-crypto-policies reports LEGACY, which re-enables SHA-1 signatures and TLS 1.0.", why: "Clients can negotiate weak ciphers with these hosts.", resolution: "Run update-crypto-policies --set DEFAULT and restart affected services.", reboot: false, playbook: true },
  { slug: "rhel8-eus", title: "Host runs a RHEL 8 minor release outside its support window", severity: "moderate", category: "Availability", summary: "RHEL 8.8 Extended Update Support has ended for this subscription.", why: "No further security errata will be published for this minor release.", resolution: "Update to RHEL 8.10, or plan the in-place upgrade to RHEL 9.", reboot: true, playbook: false, match: (s) => s.os === "RHEL 8.8" },
  { slug: "leapp-inhibitor", title: "In-place upgrade to RHEL 9 is blocked by a deprecated network-scripts configuration", severity: "low", category: "Availability", summary: "ifcfg files use options that NetworkManager no longer reads.", why: "These hosts are on the 2027 RHEL 9 migration plan.", resolution: "Migrate the ifcfg files to keyfiles with nmcli connection migrate.", reboot: false, playbook: false, match: isOld },
  { slug: "nfs-hard", title: "NFS mounts use the soft option for data volumes", severity: "moderate", category: "Stability", summary: "soft mounts return I/O errors to applications when the server is slow.", why: "Applications can write partial files without noticing.", resolution: "Remount with hard,timeo=600 for data volumes.", reboot: false, playbook: true, match: has("storage") },
  { slug: "es-swappiness", title: "Elasticsearch nodes allow swapping", severity: "moderate", category: "Performance", summary: "vm.swappiness is 60 and memory locking is off, so the JVM heap can be paged out.", why: "Garbage collection pauses grow from milliseconds to seconds when the heap is swapped.", resolution: "Set vm.swappiness=1 and bootstrap.memory_lock: true.", reboot: false, playbook: true, match: has("logging") },
  { slug: "kafka-fd", title: "Kafka brokers are close to the open file limit", severity: "important", category: "Availability", summary: "The broker uses 61,000 of 65,536 allowed file descriptors.", why: "When the limit is reached the broker stops accepting connections and partitions go offline.", resolution: "Raise LimitNOFILE in the kafka.service drop-in to 262144.", reboot: false, playbook: true, match: has("streaming") },
  { slug: "idm-replication", title: "Identity Management replication agreement has conflicts", severity: "important", category: "Stability", summary: "ipa-replica-manage reports update conflicts between replicas.", why: "Users and sudo rules can differ depending on which replica answers.", resolution: "Resolve the conflict entries and re-initialise the replica from the healthiest peer.", reboot: false, playbook: false, match: has("idm") },
  { slug: "sudo-nopasswd", title: "sudoers grants NOPASSWD: ALL to a shared account", severity: "important", category: "Security", summary: "A sudoers drop-in lets the deploy account run any command without a password.", why: "Anyone with the deploy key has root on these hosts.", resolution: "Limit the rule to the commands the deployment actually needs.", reboot: false, playbook: true },
  { slug: "firewalld-off", title: "firewalld is stopped", severity: "important", category: "Security", summary: "firewalld.service is inactive and nftables has no rules loaded.", why: "Every listening service on the host is reachable from its subnet.", resolution: "Enable firewalld and apply the zone for the host's role.", reboot: false, playbook: true },
  { slug: "smart-predictive", title: "Disk reports a SMART predictive failure", severity: "important", category: "Availability", summary: "smartd logged a reallocated sector count above threshold.", why: "The disk is likely to fail within weeks.", resolution: "Replace the disk and let the RAID array rebuild.", reboot: false, playbook: false },
  { slug: "ntp-stratum", title: "Time source is a stratum 10 local clock", severity: "low", category: "Availability", summary: "chronyd falls back to the local clock because no upstream server answers.", why: "Hosts drift apart slowly, which breaks Kerberos once the skew passes 5 minutes.", resolution: "Allow UDP 123 to the internal NTP pool.", reboot: false, playbook: true },
  { slug: "mtu-mismatch", title: "Network interface MTU does not match the switch port", severity: "low", category: "Performance", summary: "The interface is set to 9000 but the path supports 1500, so large packets are fragmented.", why: "Throughput drops and some TCP sessions stall.", resolution: "Set the MTU to 1500 or enable jumbo frames end to end.", reboot: false, playbook: true },
  { slug: "insights-stale", title: "Insights client has not uploaded for more than 7 days", severity: "low", category: "Availability", summary: "insights-client.timer is disabled.", why: "Recommendations for these hosts are based on old data.", resolution: "Enable insights-client.timer.", reboot: false, playbook: true },
  { slug: "selinux-permissive", title: "SELinux is in permissive mode", severity: "moderate", category: "Security", summary: "Policy denials are logged but not enforced.", why: "A compromised service is not confined.", resolution: "Set SELINUX=enforcing and relabel on next boot.", reboot: true, playbook: true },
  { slug: "httpd-mpm", title: "Apache httpd uses the prefork MPM", severity: "low", category: "Performance", summary: "prefork starts one process per connection.", why: "Memory use grows linearly with concurrent connections.", resolution: "Switch to the event MPM.", reboot: false, playbook: true, match: has("web") },
  { slug: "hana-numa", title: "SAP HANA host has automatic NUMA balancing enabled", severity: "moderate", category: "Performance", summary: "kernel.numa_balancing=1 moves HANA memory pages between nodes.", why: "SAP note 2777782 requires it to be off.", resolution: "Set kernel.numa_balancing=0.", reboot: false, playbook: true, match: has("sap") },
  { slug: "ssh-weak-mac", title: "OpenSSH allows hmac-sha1", severity: "low", category: "Security", summary: "The sshd MACs list still includes hmac-sha1.", why: "Weak MACs are flagged by every external scanner.", resolution: "Remove hmac-sha1 from MACs or switch the crypto policy to DEFAULT.", reboot: false, playbook: true, match: has("ssh") },
  { slug: "ocp-worker-kubelet", title: "OpenShift worker kubelet reserves too little system memory", severity: "moderate", category: "Stability", summary: "system-reserved memory is 500 Mi on 128 Gi workers.", why: "Under load the kernel OOM-kills system daemons before evicting pods.", resolution: "Set systemReserved memory to at least 4 Gi in the KubeletConfig.", reboot: false, playbook: false, match: has("ocp") },
  { slug: "ocp-worker-chrony", title: "OpenShift worker uses a different time source than its control plane", severity: "low", category: "Availability", summary: "The worker syncs to a public pool while control-plane nodes use the internal one.", why: "Small skews delay certificate rotation.", resolution: "Apply the chrony MachineConfig to the worker pool.", reboot: false, playbook: true, match: has("ocp") },
];

function buildFindings(ws: "production" | "staging", pool: RhelSystem[], clusters: Cluster[], rules: Rule[], idPrefix: string) {
  return rules.flatMap((rule): Finding[] => {
    const candidates = pool.filter(rule.match ?? (() => true));
    if (candidates.length === 0) return [];
    const n = Math.min(candidates.length, rule.match ? int(1, Math.max(1, Math.ceil(candidates.length * 0.7))) : int(2, 24));
    const affected = sample(candidates, n);
    const clusterIds = [...new Set(affected.map((s) => s.clusterId).filter((c): c is string => !!c))];
    const first = int(60 * 24, 60 * 24 * 40);
    return [
      {
        id: `${idPrefix}${rule.slug}`,
        workspace: ws,
        service: "rhel",
        title: rule.title,
        severity: rule.severity,
        category: rule.category,
        summary: rule.summary,
        why: rule.why,
        resolution: rule.resolution,
        affectedSystemIds: affected.map((s) => s.id),
        newlyAffectedSystemIds: [],
        relatedClusterIds: clusterIds.filter((c) => clusters.some((k) => k.id === c)),
        relatedCveIds: [],
        firstSeen: ago(first),
        updatedAt: ago(int(60, first)),
        rebootRequired: rule.reboot,
        playbook: rule.playbook,
      },
    ];
  });
}

export const MORE_FINDINGS: Finding[] = [
  ...buildFindings("production", prod.systems, prod.clusters, RULES, "rec-"),
  ...buildFindings("staging", stg.systems, stg.clusters, sample(RULES, 14), "rec-stg-"),
];

const PACKAGES: [string, string][] = [
  ["kernel", "out-of-bounds write in the io_uring buffer ring"],
  ["kernel", "race condition in the ext4 extent tree"],
  ["kernel", "information leak in the Bluetooth L2CAP socket"],
  ["kernel", "privilege escalation through the eBPF verifier"],
  ["openssl", "denial of service when parsing a crafted X.509 policy constraint"],
  ["openssl", "NULL pointer dereference in PKCS#12 handling"],
  ["glibc", "stack overflow in getaddrinfo with long hostnames"],
  ["curl", "cookie injection across domains with mixed case"],
  ["curl", "HSTS bypass through IDN hostnames"],
  ["sudo", "heap overflow when parsing a long -e argument"],
  ["systemd", "local denial of service through crafted unit names"],
  ["python3", "path traversal in tarfile extraction"],
  ["python3", "ReDoS in the email header parser"],
  ["nginx", "memory disclosure in the HTTP/3 module"],
  ["httpd", "request smuggling with mod_proxy and chunked encoding"],
  ["openssh", "pre-auth double free in the sshd privsep child"],
  ["libxml2", "use-after-free when parsing XInclude"],
  ["bind", "resolver crash on a crafted DNSSEC response"],
  ["podman", "container escape through a crafted volume mount"],
  ["runc", "file descriptor leak lets a container access the host filesystem"],
  ["golang", "excessive memory use in net/http header parsing"],
  ["nodejs", "HTTP request smuggling through obsolete line folding"],
  ["postgresql", "SQL injection in quoting of multibyte characters"],
  ["samba", "authentication bypass with a crafted Kerberos ticket"],
  ["expat", "integer overflow in XML_GetBuffer"],
  ["zlib", "heap overflow in inflateGetHeader"],
  ["libtiff", "out-of-bounds read in tiffcrop"],
  ["vim", "heap use-after-free in the quickfix list"],
  ["git", "remote code execution through crafted submodule paths"],
  ["rsync", "information leak through uninitialized stack memory"],
  ["krb5", "memory corruption in the GSS message token parser"],
  ["grub2", "secure boot bypass through a crafted font file"],
  ["shim", "out-of-bounds write when loading a crafted PE image"],
  ["cups", "remote code execution through a malicious IPP printer"],
  ["libssh", "authentication bypass when the server uses GSSAPI"],
  ["less", "command injection through LESSOPEN with crafted file names"],
  ["perl", "heap overflow in the regex engine"],
  ["sqlite", "use-after-free in the JSON functions"],
  ["dnsmasq", "cache poisoning through birthday attack on query IDs"],
  ["unbound", "denial of service through NSEC3 iterations"],
  ["haproxy", "HTTP/2 rapid reset denial of service"],
  ["redis", "Lua sandbox escape"],
  ["mariadb", "privilege escalation through a crafted stored procedure"],
  ["elasticsearch", "denial of service through deeply nested aggregations"],
  ["java-17-openjdk", "certificate validation bypass in the TLS client"],
  ["java-21-openjdk", "integer overflow in the image decoder"],
  ["qemu-kvm", "guest-to-host escape through the virtio-net device"],
  ["libvirt", "denial of service through a crafted XML domain definition"],
  ["NetworkManager", "local privilege escalation through a crafted connection profile"],
  ["cockpit", "cross-site scripting in the terminal page"],
  ["polkit", "local privilege escalation through pkexec environment handling"],
  ["dbus", "denial of service from an unprivileged client"],
  ["firefox", "use-after-free in the WebAssembly compiler"],
  ["libarchive", "heap overflow in the RAR reader"],
  ["ImageMagick", "arbitrary file read through a crafted SVG"],
  ["ghostscript", "sandbox escape through the %pipe% device"],
  ["tomcat", "request smuggling through invalid trailer headers"],
  ["squid", "denial of service in the ESI parser"],
  ["xz", "integer overflow in the LZMA decoder"],
  ["libpng", "out-of-bounds read in the APNG reader"],
];

const severityFor = (cvss: number): Severity => (cvss >= 9 ? "critical" : cvss >= 7 ? "important" : cvss >= 4 ? "moderate" : "low");

export const MORE_CVES: Cve[] = PACKAGES.map(([pkg, what], i) => {
  const year = i % 3 === 0 ? 2025 : 2026;
  const id = `CVE-${year}-${year === 2025 ? int(30000, 58999) : pad(int(1000, 9800), 4)}`;
  const cvss = Math.round((pkg === "kernel" || pkg === "openssh" || pkg === "runc" ? 6.5 + rand() * 3.2 : 2.5 + rand() * 7) * 10) / 10;
  const prodHosts = sample(prod.systems, int(0, 30)).map((s) => s.id);
  const stgHosts = chance(0.6) ? sample(stg.systems, int(1, 12)).map((s) => s.id) : [];
  const ocpRelated = ["kernel", "runc", "podman", "golang", "openssl", "glibc"].includes(pkg);
  const prodClusters = ocpRelated ? sample(prod.clusters, int(1, 6)).map((c) => c.id) : [];
  const stgClusters = ocpRelated && chance(0.5) ? sample(stg.clusters, int(1, 3)).map((c) => c.id) : [];
  const rhelSystems: Cve["rhelSystems"] = {};
  if (prodHosts.length) rhelSystems.production = prodHosts;
  if (stgHosts.length) rhelSystems.staging = stgHosts;
  const clusters: Cve["clusters"] = {};
  if (prodClusters.length) clusters.production = prodClusters;
  if (stgClusters.length) clusters.staging = stgClusters;
  return {
    id,
    title: `${pkg}: ${what}`,
    severity: severityFor(cvss),
    cvss,
    published: ago(int(60 * 24 * 2, 60 * 24 * 300)),
    rhelSystems,
    clusters,
  };
}).filter((c, i, all) => all.findIndex((x) => x.id === c.id) === i);

const TEMPLATES: { name: string; inventories: string[]; failure?: string }[] = [
  { name: "Apply security errata (rolling)", inventories: ["web-tier", "api-tier", "batch"], failure: "Package transaction failed: conflicting requests for kernel-core" },
  { name: "Patch kernel on OpenShift workers (rolling)", inventories: ["ocp-prod-ams workers", "ocp-prod-mad workers", "ocp-prod-lis workers"], failure: "Drain timed out: pods with PodDisruptionBudget could not be evicted" },
  { name: "Rotate TLS certificates", inventories: ["web-tier", "lb-tier", "db-prod"], failure: "Handler 'reload haproxy' failed: configuration check returned errors" },
  { name: "Harden sshd (CIS 5.2)", inventories: ["dmz-hosts", "sftp-gateways"], failure: "Handler 'reload sshd' failed: sshd -t reported a bad option" },
  { name: "Enforce SELinux", inventories: ["all-rhel9", "stg-templates"] },
  { name: "Configure chronyd time sources", inventories: ["all-hosts", "dmz-hosts"] },
  { name: "Backup PostgreSQL to object storage", inventories: ["db-prod", "db-stg"], failure: "pg_basebackup exited 1: could not connect to server" },
  { name: "Refresh Satellite content views", inventories: ["capsules"] },
  { name: "Deploy Prometheus node exporter", inventories: ["all-hosts"] },
  { name: "Extend /var logical volume", inventories: ["upgrade-wave-1", "upgrade-wave-2"], failure: "lvextend: insufficient free extents in volume group rhel" },
  { name: "Leapp pre-upgrade report", inventories: ["upgrade-wave-1", "upgrade-wave-2"] },
  { name: "Restart Kafka brokers (rolling)", inventories: ["kafka-prod"], failure: "Broker did not rejoin the ISR within 600 s" },
  { name: "Tune SAP HANA kernel parameters", inventories: ["hana-prod"] },
  { name: "Enable fapolicyd", inventories: ["pci-hosts"], failure: "fapolicyd failed to start: trust database is empty" },
  { name: "Clean up old journal files", inventories: ["all-hosts"] },
  { name: "Register hosts with Insights", inventories: ["new-hosts"] },
];

function buildJobs(ws: "production" | "staging", count: number, firstNumber: number, startMin: number, hosts: RhelSystem[]): JobRun[] {
  const jobs: JobRun[] = [];
  let number = firstNumber;
  let minutes = startMin;
  for (let i = 0; i < count; i++) {
    const t = pick(TEMPLATES);
    const failed = !!t.failure && chance(0.14);
    const running = !failed && i < 2 && ws === "production";

    const startMin = running ? int(2, 20) : minutes;
    const ranSec = int(35, 1800);
    jobs.push({
      id: `job-${number}`,
      workspace: ws,
      number,
      template: t.name,
      status: running ? "running" : failed ? "failed" : "successful",
      startedAt: ago(startMin),
      durationSec: running ? startMin * 60 : ranSec,
      inventory: pick(t.inventories),
      failedHost: failed ? pick(hosts).hostname : undefined,
      message: failed ? t.failure : undefined,
    });
    number -= int(1, 6);
    minutes += int(25, 240);
  }
  return jobs;
}

export const MORE_JOBS: JobRun[] = [
  ...buildJobs("production", 130, 48186, 60 * 27, prod.systems),
  ...buildJobs("staging", 45, 7727, 60 * 6, stg.systems),
];

function buildNotifications(ws: "production" | "staging", n: number): ConsoleNotification[] {
  const findings = MORE_FINDINGS.filter((f) => f.workspace === ws);
  const jobs = MORE_JOBS.filter((j) => j.workspace === ws && j.status === "failed");
  const clusters = MORE_CLUSTERS.filter((c) => c.workspace === ws && c.health !== "healthy");
  const cves = MORE_CVES.filter((c) => c.rhelSystems[ws as WorkspaceId]?.length);
  const out: ConsoleNotification[] = [];
  let minutes = 60 * 11;
  for (let i = 0; i < n; i++) {
    const kind = i % 4;
    const id = `ntf-${ws === "production" ? "p" : "s"}${pad(i + 1, 3)}`;
    minutes += int(40, 400);
    if (kind === 0 && findings.length) {
      const f = pick(findings);
      out.push({ id, workspace: ws, service: "rhel", title: `${f.affectedSystemIds.length} systems match an Advisor recommendation`, body: f.title, severity: f.severity, at: ago(minutes), href: `/rhel/advisor/recommendations/${f.id}` });
    } else if (kind === 1 && jobs.length) {
      const j = pick(jobs);
      out.push({ id, workspace: ws, service: "ansible", title: `Job #${j.number} failed on ${j.failedHost}`, body: `${j.template}: ${j.message}`, severity: "moderate", at: ago(minutes), href: "/ansible/analytics/job-explorer?status=failed" });
    } else if (kind === 2 && clusters.length) {
      const c = pick(clusters);
      out.push({ id, workspace: ws, service: "openshift", title: `${c.name} needs attention`, body: c.healthReason ?? "Cluster health changed", severity: c.health === "unknown" ? "info" : "moderate", at: ago(minutes), href: `/openshift/clusters/${c.id}` });
    } else if (cves.length) {
      const c = pick(cves);
      out.push({ id, workspace: ws, service: "rhel", title: `${c.id} affects ${c.rhelSystems[ws as WorkspaceId]!.length} systems`, body: c.title, severity: c.severity, at: ago(minutes), href: `/rhel/vulnerability/cves/${c.id}` });
    }
  }
  return out;
}

export const MORE_NOTIFICATIONS: ConsoleNotification[] = [...buildNotifications("production", 24), ...buildNotifications("staging", 10)];

function buildAttention(ws: "production" | "staging", n: number): AttentionItem[] {
  const findings = MORE_FINDINGS.filter((f) => f.workspace === ws && f.severity !== "low").sort((a, b) => b.affectedSystemIds.length - a.affectedSystemIds.length);
  const failed = MORE_JOBS.filter((j) => j.workspace === ws && j.status === "failed");
  const clusters = MORE_CLUSTERS.filter((c) => c.workspace === ws && c.health !== "healthy");
  const items: AttentionItem[] = [];

  clusters.forEach((c) => {
    items.push({
      id: `att-${c.id}`,
      workspace: ws,
      service: "openshift",
      severity: c.health === "unknown" ? "low" : "moderate",
      title: c.health === "unknown" ? `${c.name} stopped sending telemetry` : `${c.name} is in warning`,
      changed: c.healthReason ?? "Cluster health changed.",
      why: c.health === "unknown" ? "The console can't tell whether workloads at this site are running." : `${c.nodes.length} nodes in ${c.region} share this cluster's capacity.`,
      updatedAt: c.updatedAt,
      action: { label: "Open cluster", href: `/openshift/clusters/${c.id}` },
      resource: { kind: "Cluster", label: c.name },
    });
  });
  failed.slice(0, 3).forEach((j) => {
    items.push({
      id: `att-${j.id}`,
      workspace: ws,
      service: "ansible",
      severity: "moderate",
      title: `${j.template} failed on ${j.failedHost}`,
      changed: `Job #${j.number} stopped after ${Math.round(j.durationSec / 60)} min: ${j.message}`,
      why: `The rest of ${j.inventory} may be in a mixed state until it is re-run.`,
      updatedAt: j.startedAt,
      action: { label: "Open failed jobs", href: "/ansible/analytics/job-explorer?status=failed" },
      resource: { kind: "Job run", label: `#${j.number}` },
    });
  });
  findings.forEach((f) => {
    items.push({
      id: `att-${f.id}`,
      workspace: ws,
      service: "rhel",
      severity: f.severity,

      title: `${f.affectedSystemIds.length} ${f.affectedSystemIds.length === 1 ? "system" : "systems"}: ${f.title}`,
      changed: `Seen on ${f.affectedSystemIds.length} ${f.affectedSystemIds.length === 1 ? "system" : "systems"} since ${SHORT_DATE.format(Date.parse(f.firstSeen))}.`,
      why: f.why,
      updatedAt: f.updatedAt,
      action: { label: "Review recommendation", href: `/rhel/advisor/recommendations/${f.id}` },
      resource: { kind: "Recommendation", label: f.id },
    });
  });
  return items.slice(0, n);
}

export const MORE_ATTENTION: AttentionItem[] = [...buildAttention("production", 16), ...buildAttention("staging", 8)];
