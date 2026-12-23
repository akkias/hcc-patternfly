export const CONSOLE = {
  user: { name: "Priya Raman", title: "Platform engineer", email: "p.raman@northwind.example", role: "Platform engineer", orgNumber: "7810342" },
  platforms: [
    { id: "console", name: "Console" },
    { id: "rhel", name: "Red Hat Enterprise Linux" },
    { id: "openshift", name: "OpenShift" },
    { id: "ansible", name: "Ansible Automation Platform" },
  ] as const,
  starred: [
    { title: "ocp-prod-west", kind: "Cluster" },
    { title: "Important recommendations", kind: "Filtered list" },
  ],
  orgs: [
    { id: "northwind", name: "Northwind Logistics", role: "Organization admin", number: "7810342" },
    { id: "labs", name: "Northwind Labs", role: "Viewer", number: "7810977" },
    { id: "tidewater", name: "Tidewater Partners", role: "Partner access", number: "6630215" },
  ],
  workspaces: [
    { id: "production", org: "northwind", name: "Production", summary: "164 systems, 5 clusters", env: "prod", readOnly: false },
    { id: "staging", org: "northwind", name: "Staging", summary: "66 systems, 3 clusters", env: "stage", readOnly: false },
    { id: "retail", org: "northwind", name: "Retail edge, APAC store pilot", summary: "4 systems, 0 clusters", env: "edge", readOnly: true },
    { id: "kundenplattform", org: "northwind", name: "Kundenplattform Zentraleuropa", summary: "1,012 systems, 5 clusters", env: "prod", readOnly: true },
    { id: "lab-1", org: "labs", name: "Lab one", summary: "12 systems, 1 cluster", env: "stage", readOnly: false },
    { id: "partner", org: "tidewater", name: "Shared estate", summary: "40 systems, 2 clusters", env: "prod", readOnly: true },
  ],

  records: [
    { id: "r1", group: "Inbox", title: "ocp-prod-west is degraded", meta: "OpenShift · Cluster · Control-plane node cp-west-1 stopped reporting", sev: "critical" },
    { id: "r2", group: "Inbox", title: "Review rhel-prod-07, newly affected by a kernel memory leak", meta: "RHEL · Recommendation", sev: "important" },
    { id: "r3", group: "Inbox", title: "CVE-2026-1842 affects 4 production systems", meta: "RHEL · CVE · Red Hat published a fixed kernel 4 days ago", sev: "important" },
    { id: "r4", group: "Records", title: "rhel-prod-07", meta: "System · RHEL 9.4 · Dublin", sev: undefined },
    { id: "r5", group: "Records", title: "ocp-prod-west", meta: "Cluster · OpenShift 4.17.9 · Dublin", sev: undefined },
    { id: "r6", group: "Services", title: "Advisor", meta: "RHEL · Recommendations for your systems", sev: undefined },
    { id: "r7", group: "Services", title: "Vulnerability", meta: "RHEL · CVEs that reach your systems", sev: undefined },
    { id: "r8", group: "Services", title: "Cluster Manager", meta: "OpenShift · Clusters and subscriptions", sev: undefined },
    { id: "a1", group: "Actions", title: "Ask Red Hat about this page", meta: "Opens Ask with this page attached", sev: undefined },
    { id: "a2", group: "Actions", title: "Pin this page", meta: "Pinned pages are watched in the navigation", sev: undefined },
    { id: "a3", group: "Actions", title: "Copy link to this page", meta: "Filters and the open peek are part of the link", sev: undefined },
  ] as { id: string; group: "Inbox" | "Records" | "Services" | "Actions"; title: string; meta: string; sev?: "critical" | "important" }[],
};
