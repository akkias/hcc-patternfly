import { CircleCheck, Server, Shield, TriangleAlert } from "@shared/icons";
import type { CheckSection } from "@shared/ComponentCheck";
import { Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table/dist/esm/components/Table";
import { Lbl } from "@shared/pf/Lbl";
import { BarList, Card, CardEmpty, CardFootLink, CardInset, CardLink, CardPart, CardSection, CardTabs, CardTile, Cell2, CoverageCard, DetailList, KitTable, Kpi, KpiRow, Meter, MetricList, numCell, RecordGrid, Ring, SegmentBar, StatCard } from "./kit";

const ROWS = [
  ["rhel-prod-01", "Web frontend", "Important", 3],
  ["rhel-prod-02", "API gateway", "Critical", 5],
  ["db-prod-pg-01", "PostgreSQL primary", "Moderate", 1],
] as const;
const TONE = { Critical: "critical", Important: "important", Moderate: "moderate" } as const;

const table = (
  <KitTable label="Sample systems">
    <Thead><Tr><Th>Name</Th><Th>Highest severity</Th><Th className={numCell}>Findings</Th></Tr></Thead>
    <Tbody>
      {ROWS.map(([n, role, sev, f]) => (
        <Tr key={n} isSelectable>
          <Td dataLabel="Name"><Cell2 detail={role}>{n}</Cell2></Td>
          <Td dataLabel="Highest severity"><Lbl tone={TONE[sev]}>{sev}</Lbl></Td>
          <Td dataLabel="Findings" className={numCell}>{f}</Td>
        </Tr>
      ))}
    </Tbody>
  </KitTable>
);

const details: [string, React.ReactNode][] = [["Version", "OpenShift 4.17.3"], ["Provider", "AWS · eu-west-1"], ["Nodes", "12 (3 control, 9 worker)"], ["Owner", "Platform team"]];
const box = (w: string, el: React.ReactNode) => <div style={{ width: "100%", maxWidth: w }}>{el}</div>;

export const kitSections: CheckSection[] = [
  {
    id: "kit-card",
    title: "Card",
    note: "One shared card for every shell: a title, an optional count, a grey subtitle and one action on the right, then the content. Flush lets a table or list run to the edges under a rule. One thin border, no shadow, nothing boxed inside it.",
    rows: [
      { label: "Text content", items: box("28rem", <Card title="Change freeze" subtitle="Production · ends in 9 h"><p style={{ margin: 0 }}>Changes to production are paused until the freeze ends.</p></Card>) },
      { label: "Count and action", items: box("28rem", <Card title="Top recommendations" count={30} subtitle="Sorted by risk" action={<CardLink href="#kit-card">View all</CardLink>}><p style={{ margin: 0 }}>Content goes here.</p></Card>) },
      { label: "Flush, with a footer", items: box("28rem", <Card flush title="Details" footer={<span>Updated 4 min ago</span>}><DetailList items={details} /></Card>) },
      {
        label: "Sections and a footer link",
        items: box("28rem", (
          <Card flush title="Vulnerabilities" count={61} subtitle="CVEs that reach this workspace" footer={<CardFootLink href="#kit-card">Highest: CVE-2026-1842 · CVSS 9.8</CardFootLink>}>
            <CardSection><p style={{ margin: 0 }}>A padded section for text or a chart.</p></CardSection>
            <MetricList items={[{ label: "Critical", value: "4", href: "#kit-card" }, { label: "Important", value: "21", href: "#kit-card" }]} />
          </Card>
        )),
      },
      {
        label: "Inset",
        items: box("28rem", (
          <Card title="Register a system" subtitle="Step 2 of 5">
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <p style={{ margin: 0 }}>Run this on the host. The one box a card may hold is this grey well: no outline, never a card in a card.</p>
              <CardInset><code>rhc connect --activation-key prod-web</code></CardInset>
            </div>
          </Card>
        )),
      },
      {
        label: "Part",
        items: box("28rem", (
          <Card title="rhel-prod-07" subtitle="Newly affected by a kernel memory leak">
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <p style={{ margin: 0 }}>What would be a card inside a card is a part instead: ruled off above, the same title, subtitle and action, no box.</p>
              <CardPart title="Across services" subtitle="What this touches in other services" action={<CardLink href="#kit-card">Peek</CardLink>}>
                <DetailList items={[["Affected", "3 systems"], ["Reboot", "Required"]]} />
              </CardPart>
            </div>
          </Card>
        )),
      },
    ],
  },
  {
    id: "kit-tile",
    title: "Link tile",
    note: "A small card that is one link, such as a service in the catalog: the card's border, radius and padding, an icon or logo, the title with an optional tag, a grey description, and one action on the right that sits above the link.",
    rows: [{
      label: "Tiles",
      items: box("100%", (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(18rem, 1fr))", gap: "0.75rem" }}>
          <CardTile href="#kit-tile" icon={<Server aria-hidden />} title="Red Hat Enterprise Linux" description="Inventory, advisor recommendations, vulnerabilities, compliance and patching." action={<CardLink href="#kit-tile">Open</CardLink>} />
          <CardTile href="#kit-tile" icon={<Shield aria-hidden />} title="Quay.io" tag={<span className="lbl" data-kind="tag">Get started</span>} description="Hosted container registry with image scanning." />
          <CardTile href="#kit-tile" title="Recommendations" />
        </div>
      )),
    }],
  },
  {
    id: "kit-stat",
    title: "Stat card",
    note: "Icon and label, the figure with a change chip, an optional bar or line, and a footer that links on. Up to four in a row. The KPI card adds the figure's make-up as a segmented bar; the coverage card shows a share of what is in scope, with its change since last week.",
    rows: [{
      label: "KPI and coverage",
      items: box("100%", (
        <KpiRow>
          <StatCard href="#kit-stat" icon={Shield} area="RHEL" range="last check-in" title="Systems at risk" value="78" note="48% of 164" noteTone="warn" prev="Yesterday 77" segments={[{ label: "critical", value: 6, tone: "critical" }, { label: "important", value: 72, tone: "important" }, { label: "other", value: 86, tone: "muted" }]} foot="Important recommendations" />
          <CoverageCard href="#kit-stat" icon={CircleCheck} title="Job success rate" subtitle="Ansible · finished runs" info="Finished runs that succeeded" covered={122} total={132} prev={94} foot="10 failed" footTone="danger" />
          <CoverageCard icon={Server} title="Systems checking in" subtitle="RHEL · last 24 h" info="Systems that reported in the last day" covered={157} total={164} foot="7 not checking in" footTone="warn" />
        </KpiRow>
      )),
    }, {
      label: "Row",
      items: box("100%", (
        <KpiRow>
          <Kpi href="#kit-stat" icon={TriangleAlert} label="Important recommendations" value="10" delta="33% of 30" deltaTone="warn" hint="Review recommendations" />
          <Kpi href="#kit-stat" icon={Shield} label="CVEs with exposure" value="42" delta="+3" deltaTone="danger" hint="Open vulnerabilities" />
          <Kpi icon={Server} label="Systems" value="164" bar={96} line="157 of 164 checking in" />
          <Kpi icon={CircleCheck} label="Job success rate" value="92%" delta="−2 pts" />
        </KpiRow>
      )),
    }],
  },
  {
    id: "kit-figures",
    title: "Card contents",
    note: "What goes inside a card. Linked metrics: label, toned note and the figure, each row a link. Bar list: shares of a whole with a bar each. Segment bar: the make-up of one figure with a counted legend. Meter: usage in a table cell, the bar clamped and the figure not. Empty: one quiet line when a card's list has nothing in it.",
    rows: [
      {
        label: "Linked metrics",
        items: box("28rem", (
          <Card flush title="Estate" subtitle="This workspace">
            <MetricList items={[
              { label: "Systems", value: "164", note: "78 at risk", tone: "warn", href: "#kit-figures" },
              { label: "Clusters", value: "12", note: "1 degraded", tone: "danger", href: "#kit-figures" },
              { label: "Job runs, 24 h", value: "132", note: "none failed", href: "#kit-figures" },
            ]} />
          </Card>
        )),
      },
      {
        label: "Bar list",
        items: box("28rem", (
          <Card title="Recommendations by severity" subtitle="30 open recommendations">
            <BarList label="Recommendations by severity" total={30} items={[
              { key: "critical", label: "Critical", value: 2, tone: "critical", href: "#kit-figures" },
              { key: "important", label: "Important", value: 8, tone: "important", href: "#kit-figures" },
              { key: "moderate", label: "Moderate", value: 14, href: "#kit-figures" },
              { key: "low", label: "Low", value: 6, extra: <span className="lbl" data-kind="tag">info</span>, href: "#kit-figures" },
            ]} />
          </Card>
        )),
      },
      {
        label: "Segment bar",
        items: box("28rem", (
          <Card title="Recommendations and CVEs" subtitle="Fix these first">
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <span className="numeral">13</span>
              <SegmentBar segments={[{ label: "recommendations", value: 4, tone: "warning" }, { label: "CVEs", value: 9, tone: "strong" }]} />
            </div>
          </Card>
        )),
      },
      { label: "Meter", items: <><Meter pct={42} label="CPU" /><Meter pct={91} label="Memory" /><Meter pct={142} label="Overcommitted" /><Meter pct={Number.NaN} label="No data" /></> },
      { label: "Empty", items: box("28rem", <Card flush title="Recent jobs" count={0}><CardEmpty>No jobs ran in the last 24 hours.</CardEmpty></Card>) },
    ],
  },
  {
    id: "kit-table",
    title: "Table",
    note: "A table sits inside its card, flush to the edges, with View all in the header. Name cells carry a grey second line.",
    rows: [{ label: "Flush table", items: box("100%", <Card flush title="Systems" count={164} subtitle="Every RHEL system in Production" action={<CardLink href="#kit-table">View all</CardLink>}>{table}</Card>) }],
  },
  {
    id: "kit-record",
    title: "Record layout",
    note: "A record page: gauges or stat cards on top, then the main card with tabs on the left and a Details card of grouped rows on the right.",
    rows: [
      { label: "Ring gauges", items: <div style={{ display: "flex", flexWrap: "wrap", gap: "2.5rem" }}><Ring pct={62} label="CPU" hint="248 of 400 cores" /><Ring pct={91} label="Memory" hint="Above 85%" /><Ring pct={100} unit="ready" label="Nodes" hint="12 of 12" /></div> },
      {
        label: "Layout",
        items: box("100%", (
          <RecordGrid
            main={<Card flush title="Cluster contents"><CardTabs base="" query={{}} value="nodes" tabs={[{ id: "nodes", label: "Nodes", count: 12 }, { id: "recs", label: "Recommendations", count: 4 }, { id: "cves", label: "CVEs", count: 9 }]} />{table}</Card>}
            side={<Card flush title="Details"><DetailList items={details} /></Card>}
          />
        )),
      },
    ],
  },
];
