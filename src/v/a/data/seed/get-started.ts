import { clustersIn, jobsIn, systemsIn } from "./records";
import { ORG, SERVICES } from "./services";
import type { Service, ServiceId } from "@a/data/types";

export interface GuideStep {
  id: string;
  title: string;
  body: string;

  minutes: number;

  action: { label: string; href: string;  external?: boolean };

  command?: string;

  detect?: "systems" | "clusters" | "jobs" | "acs-instance" | "acs-secured";
}

export interface Guide {
  id: string;

  intro: string;
  steps: GuideStep[];
  learn: { label: string; href: string }[];
}

const DOCS = "https://docs.redhat.com/en/documentation";

export const CONSOLE_GUIDE: Guide = {
  id: "console",
  intro: "Connect what you run, bring your team in, and decide where alerts go. Each step links to the service guide that finishes it.",
  steps: [
    {
      id: "connect-rhel",
      title: "Connect your RHEL systems",
      body: "Register systems with an activation key so the console can check them for risks, CVEs and compliance drift.",
      minutes: 10,
      action: { label: "RHEL guide", href: "/rhel/get-started" },
      detect: "systems",
    },
    {
      id: "connect-openshift",
      title: "Register an OpenShift cluster",
      body: "Clusters installed with your pull secret report in on their own. Register the others by cluster ID.",
      minutes: 5,
      action: { label: "OpenShift guide", href: "/openshift/get-started" },
      detect: "clusters",
    },
    {
      id: "connect-ansible",
      title: "Send automation data from Ansible",
      body: "Turn on Automation Analytics in your controller so job runs, failures and savings show up here.",
      minutes: 5,
      action: { label: "Ansible guide", href: "/ansible/get-started" },
      detect: "jobs",
    },
    {
      id: "invite-team",
      title: "Invite your team and assign roles",
      body: "Add people to groups, give each group a role, and scope it to the workspaces it should see.",
      minutes: 10,
      action: { label: "IAM guide", href: "/iam/get-started" },
    },
    {
      id: "route-alerts",
      title: "Route alerts to where your team works",
      body: "Connect Slack, Microsoft Teams, PagerDuty or email, then choose which events reach each one.",
      minutes: 5,
      action: { label: "Settings guide", href: "/console-settings/get-started" },
    },
    {
      id: "first-decision",
      title: "Make your first decision in the Inbox",
      body: "Everything that needs a person lands in the Inbox. Plan a fix, snooze or mark one item done to see how it flows.",
      minutes: 2,
      action: { label: "Open Inbox", href: "/inbox" },
    },
  ],
  learn: [
    { label: "Hybrid Cloud Console overview", href: `${DOCS}/red_hat_hybrid_cloud_console/` },
    { label: "Workspaces and access", href: `${DOCS}/red_hat_hybrid_cloud_console/1-latest/html/user_access_configuration_guide_for_role-based_access_control_rbac/` },
  ],
};

const SERVICE_GUIDES: Partial<Record<ServiceId, Omit<Guide, "id">>> = {
  rhel: {
    intro: "Find risks, CVEs and compliance gaps across your RHEL fleet, then fix them with a generated playbook.",
    steps: [
      {
        id: "activation-key",
        title: "Create an activation key",
        body: "The key ties a system to your organization and this workspace without sharing anyone's credentials.",
        minutes: 2,
        action: { label: "Systems", href: "/rhel/inventory/systems" },
      },
      {
        id: "register",
        title: "Register a host",
        body: "Run this as root on each host. It connects the host, installs the client and runs a first check.",
        minutes: 5,
        command: `rhc connect --activation-key <your-key> --organization ${ORG.orgId}`,
        action: { label: "Systems", href: "/rhel/inventory/systems" },
        detect: "systems",
      },
      {
        id: "review-advisor",
        title: "Review advisor recommendations",
        body: "Start with critical and important recommendations. Each one says what breaks, on which systems, and how to fix it.",
        minutes: 5,
        action: { label: "Recommendations", href: "/rhel/advisor/recommendations?severity=critical" },
      },
      {
        id: "first-remediation",
        title: "Fix something with a playbook",
        body: "Pick a recommendation with a playbook, choose the systems, and run it now or in a change window.",
        minutes: 10,
        action: { label: "Remediations", href: "/rhel/remediations" },
      },
      {
        id: "compliance-policy",
        title: "Assign a compliance policy",
        body: "Choose a SCAP profile such as CIS or PCI-DSS and the systems it applies to. Reports follow each scan.",
        minutes: 5,
        action: { label: "SCAP policies", href: "/rhel/compliance/policies" },
      },
    ],
    learn: [
      { label: "Getting started with Red Hat Lightspeed", href: `${DOCS}/red_hat_insights/` },
      { label: "Remote host configuration (rhc)", href: `${DOCS}/red_hat_enterprise_linux/9/html/remote_host_configuration_and_management/` },
    ],
  },
  openshift: {
    intro: "See every OpenShift cluster in one place: health, upgrades, advisor recommendations and subscriptions.",
    steps: [
      {
        id: "pull-secret",
        title: "Install with your pull secret",
        body: "Clusters installed with the pull secret from Downloads report telemetry and appear here on their own.",
        minutes: 2,
        action: { label: "Downloads", href: "/openshift/downloads" },
      },
      {
        id: "register-cluster",
        title: "Register an existing cluster",
        body: "For clusters that can't send telemetry, copy the cluster ID and register it by hand.",
        minutes: 5,
        command: "oc get clusterversion -o jsonpath='{.items[].spec.clusterID}{\"\\n\"}'",
        action: { label: "Clusters", href: "/openshift/clusters" },
        detect: "clusters",
      },
      {
        id: "advisor",
        title: "Check advisor recommendations",
        body: "Advisor flags misconfigurations and known issues before they cause an outage or block an upgrade.",
        minutes: 5,
        action: { label: "Recommendations", href: "/openshift/advisor/recommendations" },
      },
      {
        id: "upgrade-channel",
        title: "Choose an upgrade channel",
        body: "Pick stable or EUS per cluster, and see which releases each one can move to.",
        minutes: 3,
        action: { label: "Releases", href: "/openshift/releases" },
      },
    ],
    learn: [
      { label: "OpenShift Cluster Manager", href: `${DOCS}/openshift_cluster_manager/` },
      { label: "Remote health monitoring", href: `${DOCS}/openshift_container_platform/4.17/html/support/remote-health-monitoring-with-connected-clusters` },
    ],
  },
  ansible: {
    intro: "See what your automation does across every controller: what ran, what failed, and the time it saved.",
    steps: [
      {
        id: "enable-analytics",
        title: "Turn on Automation Analytics",
        body: "In your controller, open Settings, then Miscellaneous System, and enable data gathering for Automation Analytics.",
        minutes: 5,
        action: { label: "Job explorer", href: "/ansible/analytics/job-explorer" },
        detect: "jobs",
      },
      {
        id: "hub-token",
        title: "Connect Automation Hub",
        body: "Load an API token into your controller so it can pull certified and validated collections.",
        minutes: 3,
        action: { label: "Collections", href: "/ansible/hub/collections" },
      },
      {
        id: "savings",
        title: "Estimate your savings",
        body: "Tell the savings planner how long each task takes by hand to see the hours automation gives back.",
        minutes: 5,
        action: { label: "Savings planner", href: "/ansible/analytics/savings" },
      },
    ],
    learn: [
      { label: "Automation Analytics", href: `${DOCS}/red_hat_ansible_automation_platform/` },
      { label: "Automation Hub", href: `${DOCS}/red_hat_ansible_automation_platform/2.5/html/getting_started_with_automation_hub/` },
    ],
  },
  acs: {
    intro: "Managed Kubernetes security: vulnerability scanning, policy and runtime detection without running Central yourself.",
    steps: [
      {
        id: "create-instance",
        title: "Create an ACS instance",
        body: "Pick a cloud region near your clusters. Red Hat runs Central for you.",
        minutes: 10,
        action: { label: "ACS instances", href: "/acs/instances" },
        detect: "acs-instance",
      },
      {
        id: "secure-cluster",
        title: "Secure your first cluster",
        body: "Generate an init bundle in Central and install the secured-cluster services on each cluster.",
        minutes: 15,
        action: { label: "ACS instances", href: "/acs/instances" },
        detect: "acs-secured",
      },
    ],
    learn: [{ label: "Advanced Cluster Security Cloud Service", href: `${DOCS}/red_hat_advanced_cluster_security_for_kubernetes/` }],
  },
  subscriptions: {
    intro: "Compare what you've bought with what you run, so renewals hold no surprises.",
    steps: [
      {
        id: "check-rhel",
        title: "Check RHEL usage against capacity",
        body: "Usage comes from registered systems. Systems that aren't registered won't count, either way.",
        minutes: 3,
        action: { label: "RHEL usage", href: "/subscriptions/rhel" },
        detect: "systems",
      },
      {
        id: "check-openshift",
        title: "Check OpenShift usage",
        body: "Core and socket usage per cluster, against the subscriptions attached to your account.",
        minutes: 3,
        action: { label: "OpenShift usage", href: "/subscriptions/openshift" },
        detect: "clusters",
      },
    ],
    learn: [{ label: "Subscriptions usage", href: `${DOCS}/subscription_central/` }],
  },
  iam: {
    intro: "Decide who can see and change what, per workspace, without sharing accounts.",
    steps: [
      {
        id: "create-group",
        title: "Create a group for each team",
        body: "Groups carry roles, so people get access by joining a group, never one person at a time.",
        minutes: 3,
        action: { label: "Groups", href: "/iam/user-access/groups" },
      },
      {
        id: "assign-roles",
        title: "Give each group a role",
        body: "Start from a built-in role such as RHEL operator or Viewer. Copy one to make your own.",
        minutes: 5,
        action: { label: "Roles", href: "/iam/user-access/roles" },
      },
      {
        id: "invite",
        title: "Invite people",
        body: "Invite by email and pick their groups. They get access the moment they accept.",
        minutes: 2,
        action: { label: "Users", href: "/iam/user-access/users" },
      },
      {
        id: "service-account",
        title: "Create a service account for automation",
        body: "Scripts and pipelines get their own identity, so a person leaving never breaks them.",
        minutes: 3,
        action: { label: "Service accounts", href: "/iam/service-accounts" },
      },
    ],
    learn: [{ label: "User access configuration", href: `${DOCS}/red_hat_hybrid_cloud_console/1-latest/html/user_access_configuration_guide_for_role-based_access_control_rbac/` }],
  },
  "console-settings": {
    intro: "Send the right events to the right place, so nobody has to watch the console to know what happened.",
    steps: [
      {
        id: "integration",
        title: "Add an integration",
        body: "Connect Slack, Microsoft Teams, Google Chat, PagerDuty, ServiceNow, Splunk or a webhook.",
        minutes: 5,
        action: { label: "Integrations", href: "/console-settings" },
      },
      {
        id: "behavior-group",
        title: "Choose which events go where",
        body: "Group events into a behavior group and attach it to an integration or an email list.",
        minutes: 5,
        action: { label: "Configure events", href: "/console-settings/notifications/configure" },
      },
      {
        id: "test-event",
        title: "Check the event log",
        body: "Every event and where it was delivered. Look here first when an alert didn't arrive.",
        minutes: 1,
        action: { label: "Event log", href: "/console-settings/notifications/event-log" },
      },
    ],
    learn: [{ label: "Configuring notifications", href: `${DOCS}/red_hat_hybrid_cloud_console/1-latest/html/configuring_notifications_on_the_red_hat_hybrid_cloud_console/` }],
  },
};

export function guideFor(service: Service): Guide {
  const g = SERVICE_GUIDES[service.id];
  if (g) return { id: service.id, ...g };
  return {
    id: service.id,
    intro: service.description,
    steps: [
      {
        id: "enable",
        title: `Turn on ${service.shortName} for this workspace`,
        body: "An organization administrator turns a service on once. Everyone with a role that includes it can then use it.",
        minutes: 2,

        action: { label: "Find an organization admin", href: "/iam/user-access/users" },
      },
      {
        id: "access",
        title: "Give your team access",
        body: `Add the ${service.shortName} roles to the groups that need them.`,
        minutes: 3,
        action: { label: "Roles", href: "/iam/user-access/roles" },
      },
      {
        id: "first-use",
        title: "Read the quick start",
        body: "A short walkthrough of the first task most teams do with this service.",
        minutes: 10,
        action: { label: "Open the documentation", href: `${DOCS}/`, external: true },
      },
    ],
    learn: [{ label: `${service.name} documentation`, href: `${DOCS}/` }],
  };
}

export interface AcsInstance { name: string; region: string; clusters: number; status: "Ready" | "Provisioning" }
export function acsInstances(ws: string): AcsInstance[] {
  return ws === "production" ? [{ name: "acs-northwind-eu", region: "eu-west-1", clusters: 3, status: "Ready" }] : [];
}

export function detected(ws: string, step: GuideStep): string | null {
  if (step.detect === "systems") {
    const n = systemsIn(ws).length;
    return n ? `${n.toLocaleString("en-US")} ${n === 1 ? "system" : "systems"} registered` : null;
  }
  if (step.detect === "clusters") {
    const n = clustersIn(ws).length;
    return n ? `${n.toLocaleString("en-US")} ${n === 1 ? "cluster" : "clusters"} reporting` : null;
  }
  if (step.detect === "jobs") {
    const n = jobsIn(ws).length;
    return n ? `${n.toLocaleString("en-US")} job ${n === 1 ? "run" : "runs"} received` : null;
  }
  if (step.detect === "acs-instance") {
    const n = acsInstances(ws).filter((i) => i.status === "Ready").length;
    return n ? `${n.toLocaleString("en-US")} ${n === 1 ? "instance" : "instances"} ready` : null;
  }
  if (step.detect === "acs-secured") {
    const n = acsInstances(ws).reduce((t, i) => t + i.clusters, 0);
    return n ? `${n.toLocaleString("en-US")} ${n === 1 ? "cluster" : "clusters"} secured` : null;
  }
  return null;
}

export const GUIDE_SERVICES = SERVICES.filter((s) => s.built);
