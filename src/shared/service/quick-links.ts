import { guideFor } from "@a/data/seed/get-started";
import type { Service } from "@a/data/types";

export function docsFor(service: Service): { label: string; href: string } {
  return guideFor(service).learn[0];
}

interface LeafCopy {
  title: string;
  what: string;
  action: { label: string; href: string };
}

const GUIDE = (service: string): LeafCopy["action"] => ({ label: "See the setup steps", href: `/${service}/get-started` });

const LEAF_COPY: Record<string, LeafCopy> = {
  "rhel:inventory/images": { title: "No images in this workspace", what: "Images built for this workspace, and the systems running each one.", action: { label: "Set up Image Builder", href: "/image-builder/get-started" } },
  "rhel:inventory/activity": { title: "No registration changes this week", what: "Systems that registered, went stale or were removed show up here, newest first.", action: { label: "Open Systems", href: "/rhel/inventory/systems" } },
  "rhel:advisor/systems": { title: "System ranking isn't ready yet", what: "Systems ordered by the recommendations that affect them, so the riskiest system is on top.", action: { label: "Open Recommendations", href: "/rhel/advisor/recommendations" } },
  "rhel:advisor/topics": { title: "No topics followed", what: "Recommendations grouped by subject, such as SAP, Azure or kernel tuning.", action: { label: "Open Recommendations", href: "/rhel/advisor/recommendations" } },
  "rhel:vulnerability/systems": { title: "Exposure by system isn't ready yet", what: "Each system with the CVEs it is exposed to, so one system can be patched in a single pass.", action: { label: "Open CVEs", href: "/rhel/vulnerability/cves" } },
  "rhel:vulnerability/reports/executive": { title: "No executive report yet", what: "A one-page summary of CVE exposure for people who don't use the console.", action: { label: "Open CVEs", href: "/rhel/vulnerability/cves" } },
  "rhel:vulnerability/reports/scheduled": { title: "No scheduled exports", what: "Send a CSV of CVEs or affected systems to a mailbox on a schedule.", action: { label: "Open CVEs", href: "/rhel/vulnerability/cves" } },
  "rhel:compliance/reports": { title: "No compliance reports yet", what: "A report appears after the first scan of a system that has a SCAP policy assigned.", action: { label: "Open SCAP policies", href: "/rhel/compliance/policies" } },
  "rhel:compliance/policies": { title: "No SCAP policies yet", what: "Pick a profile such as CIS or PCI-DSS and the systems it applies to.", action: GUIDE("rhel") },
  "rhel:malware": { title: "No malware matches", what: "Systems are scanned against Red Hat's malware signatures; any match is listed here.", action: { label: "Open Systems", href: "/rhel/inventory/systems" } },
  "rhel:content/packages": { title: "Package list isn't built yet", what: "Every package installed across your systems, with the ones that can be updated. It fills in after the next check-in.", action: { label: "Open Advisories", href: "/rhel/content/advisories" } },
  "rhel:content/repositories": { title: "No custom repositories", what: "Add your own or third-party repositories to use in images and patch templates.", action: { label: "Set up Image Builder", href: "/image-builder/get-started" } },
  "rhel:tasks": { title: "No tasks have run", what: "Run Red Hat's ready-made tasks, such as a pre-upgrade check, on the systems you choose.", action: { label: "Choose systems", href: "/rhel/inventory/systems" } },
  "openshift:advisor/clusters": { title: "Advisor hasn't flagged a cluster", what: "Clusters with a known issue or misconfiguration are listed here, worst first.", action: { label: "Open Clusters", href: "/openshift/clusters" } },
  "openshift:advisor/recommendations": { title: "No OpenShift recommendations", what: "Known issues Advisor found on your clusters, each with its fix.", action: { label: "Open Clusters", href: "/openshift/clusters" } },
  "openshift:advisor/workloads": { title: "No workload recommendations", what: "Advice for deployments and pods, from clusters that send workload data.", action: { label: "Open Clusters", href: "/openshift/clusters" } },
  "openshift:subscriptions": { title: "Usage is tracked in Subscriptions", what: "Which subscription covers each cluster. Cluster and node usage is in the Subscriptions service.", action: { label: "Open OpenShift usage", href: "/subscriptions/openshift" } },
  "openshift:downloads": { title: "No downloads listed yet", what: "Installers, the oc command-line tool and your pull secret, by platform.", action: GUIDE("openshift") },
  "ansible:analytics/reports": { title: "No saved reports", what: "Charts of job runs, host changes and module use across your controllers.", action: { label: "Open Job explorer", href: "/ansible/analytics/job-explorer" } },
  "ansible:analytics/savings": { title: "No savings plan yet", what: "Say how long each task takes by hand to see the hours automation gives back.", action: { label: "Open Job explorer", href: "/ansible/analytics/job-explorer" } },
  "ansible:hub/collections": { title: "No collections synced", what: "Certified and validated collections your controllers can pull from Automation Hub.", action: GUIDE("ansible") },
  "ansible:hub/execution-environments": { title: "No execution environments", what: "Container images that hold the runtime and collections a job runs in.", action: GUIDE("ansible") },
  "iam:user-access/groups": { title: "No groups yet", what: "Groups carry roles, so people get access by joining one, never one person at a time.", action: { label: "Open Users", href: "/iam/user-access/users" } },
  "iam:user-access/roles": { title: "No custom roles yet", what: "Roles say what a group can see and change. Copy a built-in role to make your own.", action: GUIDE("iam") },
  "iam:service-accounts": { title: "No service accounts", what: "Identities for scripts and pipelines, so a person leaving never breaks them.", action: GUIDE("iam") },
  "console-settings:notifications/configure": { title: "No behavior groups yet", what: "Choose which events reach each integration or email list.", action: { label: "Open Integrations", href: "/console-settings" } },
  "console-settings:notifications/event-log": { title: "No events in the last 14 days", what: "Every event and where it was delivered. Look here first when an alert didn't arrive.", action: { label: "Open Integrations", href: "/console-settings" } },
};

const LEAF_ABOUT: Record<string, string> = {
  "rhel:inventory/systems": "Every registered system, with its status, tags and open findings.",
  "rhel:advisor/recommendations": "Known issues on your systems, worst first, each with its fix.",
  "rhel:vulnerability/cves": "The CVEs your systems are exposed to, by severity.",
  "rhel:remediations": "The fixes you planned, and how each run went.",
  "rhel:content/advisories": "Red Hat's fixes for the CVEs and bugs on your systems.",
  "openshift:clusters": "Every cluster, with its health, version and nodes.",
  "openshift:releases": "The releases your clusters run, and where each one can move next.",
  "openshift:vulnerability/cves": "The CVEs your clusters are exposed to, by severity.",
  "ansible:analytics/job-explorer": "Every job run: what ran, where, and how it ended.",
  "acs:instances": "The ACS instances that secure clusters in this workspace.",
  "subscriptions:rhel": "RHEL systems counted toward your subscriptions, by release.",
  "subscriptions:openshift": "Clusters and nodes counted, and who bills each one.",
  "iam:user-access/users": "The people in your organization and what each can reach.",
  "iam:user-access/workspaces": "Your workspaces, what each holds and who can change it.",
};
export function leafAbout(service: Service, path: string): string {
  if (path === "get-started") return `The setup steps for ${service.shortName}, with what is already done.`;
  return LEAF_ABOUT[`${service.id}:${path}`] ?? LEAF_COPY[`${service.id}:${path}`]?.what ?? `Open ${service.shortName}.`;
}

export function quickLinks(ws: string, service: Service, paths?: string[]): { href: string; label: string; description: string }[] {
  const leaves = service.nav.flatMap((n) => (n.kind === "link" ? [n] : n.children.flatMap((c) => (c.kind === "link" ? [c] : [])))).filter((l) => l.path);
  const picked = paths ? paths.flatMap((p) => leaves.filter((l) => l.path === p)) : leaves;
  return picked.map((l) => ({ href: `/${ws}/${service.id}/${l.path}`, label: l.label, description: leafAbout(service, l.path) }));
}
