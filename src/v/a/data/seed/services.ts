import type { NavGroup, NavLeaf, NavNode, Service, ServiceId, Workspace, WorkspaceId } from "@a/data/types";
import { STRESS_WORKSPACES } from "@a/data/fixtures/stress";

const link = (id: string, label: string, path: string, extra: Partial<NavLeaf> = {}): NavLeaf => ({
  kind: "link",
  id,
  label,
  path,
  ...extra,
});
const group = (id: string, label: string, children: NavNode[], icon?: NavGroup["icon"]): NavGroup => ({
  kind: "group",
  id,
  label,
  children,
  icon,
});

export const SERVICES: Service[] = [
  {
    id: "rhel",
    name: "Red Hat Enterprise Linux",
    shortName: "RHEL",
    description: "Inventory, advisor recommendations, vulnerabilities, compliance and patching for RHEL systems.",
    category: "Platforms",
    icon: "server",
    built: true,
    nav: [
      link("rhel-overview", "Overview", "", { icon: "home" }),
      group(
        "rhel-inventory",
        "Inventory",
        [
          link("rhel-systems", "Systems", "inventory/systems", { keywords: ["hosts", "machines"] }),
          link("rhel-images", "Images", "inventory/images"),
          link("rhel-activity", "Activity", "inventory/activity"),
        ],
        "database",
      ),
      group(
        "rhel-security",
        "Security",
        [
          group("rhel-advisor", "Advisor", [
            link("rhel-advisor-recs", "Recommendations", "advisor/recommendations", { keywords: ["findings", "rules"] }),
            link("rhel-advisor-systems", "Systems", "advisor/systems"),
            link("rhel-advisor-topics", "Topics", "advisor/topics"),
          ]),
          group("rhel-vuln", "Vulnerability", [
            link("rhel-cves", "CVEs", "vulnerability/cves", { keywords: ["vulnerabilities", "security advisories"] }),
            link("rhel-vuln-systems", "Systems", "vulnerability/systems"),
            group("rhel-vuln-reports", "Reports", [
              link("rhel-vuln-exec", "Executive report", "vulnerability/reports/executive"),
              link("rhel-vuln-scheduled", "Scheduled exports", "vulnerability/reports/scheduled", {
                keywords: ["csv", "export"],
              }),
            ]),
          ]),
          group("rhel-compliance", "Compliance", [
            link("rhel-compliance-reports", "Reports", "compliance/reports"),
            link("rhel-compliance-policies", "SCAP policies and tailoring files", "compliance/policies"),
          ]),
          link("rhel-malware", "Malware detection", "malware"),
        ],
        "shield",
      ),
      group(
        "rhel-content",
        "Content",
        [
          link("rhel-advisories", "Advisories", "content/advisories", { keywords: ["errata", "patch"] }),
          link("rhel-packages", "Packages", "content/packages"),
          link("rhel-repos", "Repositories", "content/repositories"),
        ],
        "packages",
      ),
      group(
        "rhel-automation",
        "Automation",
        [link("rhel-remediations", "Remediations", "remediations", { keywords: ["playbook"] }), link("rhel-tasks", "Tasks", "tasks")],
        "tools",
      ),
    ],
  },
  {
    id: "openshift",
    name: "OpenShift",
    shortName: "OpenShift",
    description: "Register, upgrade and inspect OpenShift clusters across clouds and datacenters.",
    category: "Platforms",
    icon: "cube",
    built: true,
    nav: [
      link("ocp-overview", "Overview", "", { icon: "home" }),
      link("ocp-clusters", "Clusters", "clusters", { icon: "network", keywords: ["cluster list", "nodes"] }),
      link("ocp-releases", "Releases", "releases", { icon: "calendar" }),
      group(
        "ocp-advisor",
        "Advisor",
        [
          link("ocp-advisor-clusters", "Clusters", "advisor/clusters"),
          link("ocp-advisor-recs", "Recommendations", "advisor/recommendations"),
          link("ocp-advisor-workloads", "Workloads", "advisor/workloads"),
        ],
        "activity",
      ),
      group("ocp-vuln", "Vulnerability", [link("ocp-cves", "CVEs", "vulnerability/cves")], "shield"),
      link("ocp-subscriptions", "Subscriptions", "subscriptions", { icon: "stats" }),
      link("ocp-downloads", "Downloads", "downloads", { icon: "packages" }),
    ],
  },
  {
    id: "ansible",
    name: "Ansible Automation Platform",
    shortName: "Ansible",
    description: "Automation analytics, job history and content from Automation Hub.",
    category: "Automation",
    icon: "flash",
    built: true,
    nav: [
      link("aap-overview", "Overview", "", { icon: "home" }),
      group(
        "aap-analytics",
        "Automation Analytics",
        [
          link("aap-jobs", "Job explorer", "analytics/job-explorer", { keywords: ["job runs", "failed jobs"] }),
          link("aap-reports", "Reports", "analytics/reports"),
          link("aap-savings", "Savings planner", "analytics/savings"),
        ],
        "stats",
      ),
      group(
        "aap-hub",
        "Automation Hub",
        [link("aap-collections", "Collections", "hub/collections"), link("aap-ee", "Execution environments", "hub/execution-environments")],
        "packages",
      ),
    ],
  },
  {
    id: "acs",
    name: "Red Hat Advanced Cluster Security for Kubernetes Cloud Service",
    shortName: "ACS Cloud Service",
    description: "Managed Kubernetes-native security: vulnerability management, policy and runtime detection.",
    category: "Security",
    icon: "shield",
    built: true,
    nav: [link("acs-overview", "Overview", "", { icon: "home" }), link("acs-instances", "ACS instances", "instances", { icon: "network" })],
  },
  {
    id: "subscriptions",
    name: "Subscriptions Usage",
    shortName: "Subscriptions",
    description: "Track subscription capacity against what is deployed.",
    category: "Management",
    icon: "stats",
    built: true,
    nav: [
      link("sub-overview", "Overview", "", { icon: "home" }),
      link("sub-rhel", "RHEL usage", "rhel", { icon: "server" }),
      link("sub-ocp", "OpenShift usage", "openshift", { icon: "cube" }),
    ],
  },
  {
    id: "iam",
    name: "Identity & Access Management",
    shortName: "IAM",
    description: "Users, groups, roles, workspaces and service accounts for your organization.",
    category: "Identity & settings",
    icon: "key",
    built: true,
    nav: [
      link("iam-overview", "Overview", "", { icon: "home" }),
      group(
        "iam-user-access",
        "User Access",
        [
          link("iam-users", "Users", "user-access/users"),
          link("iam-groups", "Groups", "user-access/groups"),
          link("iam-roles", "Roles", "user-access/roles"),
          link("iam-workspaces", "Workspaces", "user-access/workspaces"),
        ],
        "group",
      ),
      link("iam-service-accounts", "Service accounts", "service-accounts", { icon: "key" }),
    ],
  },
  {
    id: "console-settings",
    name: "Console settings",
    shortName: "Settings",
    description: "Integrations, notification behavior and console preferences.",
    category: "Identity & settings",
    icon: "settings",
    built: true,
    nav: [
      link("set-integrations", "Integrations", "", { icon: "network" }),
      group(
        "set-notifications",
        "Notifications",
        [link("set-notif-overview", "Configure events", "notifications/configure"), link("set-event-log", "Event log", "notifications/event-log")],
        "bell",
      ),
    ],
  },

  ...(
    [
      ["image-builder", "Image Builder", "Image Builder", "Build customized RHEL images for cloud, edge and bare metal.", "Platforms", "packages"],
      ["edge-manager", "Red Hat Edge Manager", "Edge Manager", "Manage fleets of edge devices declaratively.", "Platforms", "antenna"],
      ["openshift-ai", "Red Hat OpenShift AI", "OpenShift AI", "Train, serve and monitor models on OpenShift.", "Platforms", "cpu"],
      ["ansible-lightspeed", "Red Hat Ansible Lightspeed", "Ansible Lightspeed", "Generative AI assistance for writing Ansible content.", "Automation", "code"],
      ["quay", "Quay.io", "Quay.io", "Hosted container registry with image scanning.", "Security", "database"],
      ["cost-management", "Cost Management", "Cost Management", "Distribute and forecast hybrid cloud spend.", "Management", "wallet"],
    ] as const
  ).map(
    ([id, name, shortName, description, category, icon]): Service => ({
      id,
      name,
      shortName,
      description,
      category,
      icon,
      built: false,
      nav: [link(`${id}-overview`, "Overview", "", { icon: "home" })],
    }),
  ),
];

for (const s of SERVICES) s.nav.splice(1, 0, link(`${s.id}-get-started`, "Get started", "get-started", { icon: "rocket", keywords: ["setup", "onboarding", "quick start"] }));

export const SERVICE_BY_ID = Object.fromEntries(SERVICES.map((s) => [s.id, s])) as Record<ServiceId, Service>;
export const CATEGORY_ORDER = ["Platforms", "Automation", "Security", "Management", "Identity & settings"] as const;

export function getService(id: string | undefined | null): Service | undefined {
  return id ? SERVICE_BY_ID[id as ServiceId] : undefined;
}

export const ORG = {
  name: "Northwind Logistics",
  orgId: "7810342",
  account: "5521097",
  user: { name: "Priya Raman", username: "praman", email: "p.raman@northwind.example", role: "Platform engineer", initials: "PR" },
};

export const WORKSPACES: Workspace[] = [
  { id: "production", name: "Production", description: "Customer-facing systems and clusters" },
  { id: "staging", name: "Staging", description: "Pre-release validation" },
  {
    id: "retail-edge-apac",
    name: "Retail edge — APAC store pilot (read-only replica)",
    description: "Pilot stores in Singapore and Sydney. A read-only copy of the stores' systems.",
    readOnly: true,
  },

  ...(process.env.NODE_ENV === "development" ? STRESS_WORKSPACES : []),
];
export const WORKSPACE_BY_ID = Object.fromEntries(WORKSPACES.map((w) => [w.id, w])) as Record<WorkspaceId, Workspace>;
export function getWorkspace(id: string | undefined | null): Workspace | undefined {
  return id ? WORKSPACE_BY_ID[id as WorkspaceId] : undefined;
}

export const DEFAULT_FAVORITES: ServiceId[] = ["rhel", "openshift", "ansible"];
