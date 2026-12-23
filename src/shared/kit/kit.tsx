import Link from "next/link";
import { Table as PfTable } from "@patternfly/react-table/dist/esm/components/Table";
import type React from "react";
import { Card as PfCard, DataList, DataListCell, DataListItem, DataListItemCells, DataListItemRow, DescriptionList, DescriptionListDescription, DescriptionListGroup, DescriptionListTerm, EmptyState, EmptyStateBody, Grid, GridItem, Progress, ProgressMeasureLocation, ProgressSize, ProgressVariant } from "@patternfly/react-core";
import { Lbl, type LblTone } from "@shared/pf/Lbl";
import s from "./kit.module.css";
import { InfoTip } from "./info-tip";
import { TabLinks } from "./card-tabs";

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");
const fmt = (n: number) => n.toLocaleString("en-US");
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Icon = React.ComponentType<any>;

export type KpiTone = "danger" | "warn" | "ok" | "neutral";

export type KitFill = "brand" | "critical" | "important" | "warning" | "moderate" | "low" | "success" | "quiet" | "strong" | "muted" | "track" | "hollow" | "ink";
const FILL: Record<KitFill, string> = {
  brand: s.fBrand, critical: s.fCritical, important: s.fImportant, warning: s.fWarning, moderate: s.fModerate, low: s.fLow,
  success: s.fSuccess, quiet: s.fQuiet, strong: s.fStrong, muted: s.fMuted, track: s.fTrack, hollow: s.fHollow, ink: s.fInk,
};
const CHIP: Record<KpiTone, string | undefined> = { danger: "critical", warn: "warning", ok: undefined, neutral: undefined };
const TEXT: Record<KpiTone, string | undefined> = { danger: s.dangerText, warn: s.warnText, ok: undefined, neutral: undefined };

export { Card } from "./KitCard";

export function CardLink({ href, onClick, children }: { href?: string; onClick?: () => void; children: React.ReactNode }) {
  return href ? <Link href={href} className={s.btn}>{children}</Link> : <button type="button" onClick={onClick} className={s.btn}>{children}</button>;
}

export function CardFootLink({ href, onClick, children }: { href?: string; onClick?: () => void; children: React.ReactNode }) {
  return href
    ? <Link href={href} className={s.footLink}>{children}</Link>
    : <button type="button" onClick={onClick} className={s.footLink}>{children}</button>;
}

export function CardSection({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx(s.section, className)}>{children}</div>;
}

export function CardInset({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return <div id={id} className={cx(s.inset, className)}>{children}</div>;
}

export function CardPart({ title, subtitle, action, children }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={s.part}>
      <header className={s.partHead}>
        <div className={s.headText}>
          <h3 className={s.title}><span className={s.titleText}>{title}</span></h3>
          {subtitle && <p className={s.sub}>{subtitle}</p>}
        </div>
        {action && <div className={s.actions}>{action}</div>}
      </header>
      {children}
    </section>
  );
}

export function CardTile({ href, onClick, icon, tone, title, tag, description, action, className }: {
  href: string; onClick?: () => void; icon?: React.ReactNode;

  tone?: "blue" | "teal" | "green" | "yellow" | "gray";
  title: React.ReactNode; tag?: React.ReactNode;
  description?: React.ReactNode; action?: React.ReactNode; className?: string;
}) {
  return (
    <PfCard data-kit-card className={cx("elev-card", s.tile, className)}>
      {icon && <span className={s.tileIcon} data-tone={tone}>{icon}</span>}
      <span className={s.tileText}>
        <span className={s.tileTitle}>
          <Link href={href} onClick={onClick} className={s.tileLink}>{title}</Link>
          {tag}
        </span>
        {description && <span className={s.tileDesc}>{description}</span>}
      </span>
      {action && <span className={s.tileAction}>{action}</span>}
    </PfCard>
  );
}

export function CardEmpty({ children }: { children: React.ReactNode }) {
  return <EmptyState variant="xs" className="hcc-card-empty"><EmptyStateBody>{children}</EmptyStateBody></EmptyState>;
}

export function Bar({ pct, tone = "brand" }: { pct: number; tone?: KitFill }) {
  const v = Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0;
  return (
    <span aria-hidden className={s.bar}>
      <span className={cx(s.barFill, FILL[tone], "t-gauge")} style={{ width: `${v}%` }} />
    </span>
  );
}

export const KpiBar = Bar;

export function KpiHead({ icon: I, title, sub, info }: { icon: Icon; title: React.ReactNode; sub?: React.ReactNode; info?: string }) {
  return (
    <span className={s.kpiHead}>
      <span className="icon-tile"><I aria-hidden /></span>
      <span className={s.kpiHeadText}>
        <span className={s.kpiTitleRow}>
          <span className={s.kpiLabel}>{title}</span>
          {info && <InfoTip text={info} />}
        </span>
        {sub && <span className={s.kpiSub}>{sub}</span>}
      </span>
    </span>
  );
}

export function KpiFigure({ value, chip, chipNote, tone = "neutral", line }: {
  value: React.ReactNode; chip?: string;

  chipNote?: string;
  tone?: KpiTone; line?: React.ReactNode;
}) {
  return (
    <span className={s.kpiFigWrap}>
      <span className={s.kpiFig}>
        <span className={cx("numeral", s.kpiValue)}>{value}</span>
        {chip && <Lbl tone={(CHIP[tone] ?? "neutral") as LblTone} title={chipNote ? `${chip} ${chipNote}` : undefined}>{chip}{chipNote && <span className="sr-only"> {chipNote}</span>}</Lbl>}
      </span>
      {line && <span className={s.kpiLine}>{line}</span>}
    </span>
  );
}

export function KpiFoot({ children, tone = "neutral", arrow = true, href, label }: { children: React.ReactNode; tone?: KpiTone; arrow?: boolean; href?: string; label?: string }) {
  const inner = (
    <>
      <span className={cx(s.kpiFootText, TEXT[tone])}>{children}</span>
      {arrow && <span aria-hidden className={cx("t-arrow", s.arrow)}>→</span>}
    </>
  );
  return href ? <Link href={href} aria-label={label} className={cx(s.kpiFoot, s.kpiFootLink)}>{inner}</Link> : <span className={s.kpiFoot}>{inner}</span>;
}

export interface Segment { label: string; value: number; tone: KitFill }

export function SegmentBar({ segments }: { segments: Segment[] }) {
  const shown = segments.filter((x) => x.value > 0);
  if (shown.length === 0) return null;
  return (
    <span className={s.seg}>
      <span aria-hidden data-part="detail" className={s.segBar}>
        {shown.map((x) => (
          <span key={x.label} className={cx(s.segPart, FILL[x.tone])} style={{ flexGrow: x.value, flexBasis: 0 }} />
        ))}
      </span>
      <span data-part="detail" className={s.legend}>
        {shown.map((x) => (
          <span key={x.label} className={s.legendItem}>
            <span aria-hidden className={cx(s.dot, FILL[x.tone])} />
            <span className={s.legendNum}>{fmt(x.value)}</span>
            {x.label}
          </span>
        ))}
      </span>
    </span>
  );
}

export function Kpi({ href, icon, label, sub, value, delta, deltaTone = "neutral", bar, barTone, line, hint, hintTone = "neutral" }: {
  href?: string; icon: Icon; label: string; sub?: React.ReactNode; value: React.ReactNode; delta?: string;
  deltaTone?: KpiTone;

  bar?: number; barTone?: KitFill; line?: React.ReactNode;
  hint?: React.ReactNode; hintTone?: KpiTone;
}) {
  const body = (
    <>
      <span className={s.kpiBody}>
        <KpiHead icon={icon} title={label} sub={sub} />
        <KpiFigure value={value} chip={delta} tone={deltaTone} line={line} />
        {bar !== undefined && <Bar pct={bar} tone={barTone} />}
      </span>
      {hint && <KpiFoot tone={hintTone} arrow={!!href}>{hint}</KpiFoot>}
    </>
  );
  return href
    ? <PfCard component={Link as unknown as "a"} {...({ href } as object)} className={cx("elev-card", s.kpi)}>{body}</PfCard>
    : <PfCard className={cx("elev-card", s.kpi)}>{body}</PfCard>;
}

export function KpiRow({ children }: { children: React.ReactNode }) {
  return <div className={s.kpiRow}>{children}</div>;
}

export function StatCard({ href, icon, area, title, value, note, noteTone = "neutral", range, prev, segments, foot }: {
  href: string; icon: Icon; tile?: string; area: string; title: string; label?: string; value: string;
  note?: string; noteTone?: KpiTone; range?: string; prev?: string; segments?: Segment[]; foot?: string;
}) {
  return (
    <PfCard component="section" aria-label={title} className={cx("elev-card", s.kpi)}>
      <span className={s.kpiBody}>
        <KpiHead icon={icon} title={title} sub={`${area}${range ? ` · ${range}` : ""}`} />
        <KpiFigure value={value} chip={note} tone={noteTone} line={prev} />
        {segments && <SegmentBar segments={segments} />}
      </span>
      <KpiFoot href={href} label={`${title}: ${foot ?? "open"}`}>{foot ?? "Open"}</KpiFoot>
    </PfCard>
  );
}

export function CoverageCard({ href, icon, title, subtitle, info, covered, total, unit = "in scope", prev, foot, footHref, footTone = "neutral", children }: {
  href?: string; icon: Icon; title: string; subtitle: string; info: string; covered: number; total: number;

  unit?: string;

  prev?: number; foot: string; footHref?: string; footTone?: KpiTone; children?: React.ReactNode;
}) {
  const pct = total ? Math.round((covered / total) * 100) : 100;
  const delta = prev === undefined ? null : pct - prev;

  const fill: KitFill = pct >= 70 ? "brand" : "warning";

  const chip = delta === null ? undefined : delta === 0 ? "No change" : `${delta > 0 ? "+" : "−"}${Math.abs(delta)} ${Math.abs(delta) === 1 ? "pt" : "pts"}`;
  const to = footHref ?? href;
  const body = (
    <>
      <span className={s.kpiBody}>
        <KpiHead icon={icon} title={title} sub={subtitle} info={info} />
        <KpiFigure value={`${pct}%`} chip={chip} chipNote={delta !== null ? "compared with last week" : undefined} tone={delta !== null && delta < 0 ? "warn" : "neutral"} line={`${fmt(covered)} of ${fmt(total)} ${unit}`} />
        <Bar pct={pct} tone={fill} />
        {children}
      </span>
      <KpiFoot tone={footTone} arrow={!!to} href={to} label={`${title}: ${foot}`}>{foot}</KpiFoot>
    </>
  );

  return <PfCard component="section" aria-label={title} className={cx("elev-card", s.kpi)}>{body}</PfCard>;
}

export function Meter({ pct, label, warnAt = 85 }: { pct: number | null; label: string; warnAt?: number }) {

  if (pct === null || !Number.isFinite(pct)) return <span className="hcc-meter-none" aria-label={`${label}: no data`}>No data</span>;
  const v = Math.max(0, Math.round(pct));

  return (
    <Progress className="hcc-meter" size={ProgressSize.sm} value={Math.min(100, v)} aria-label={label} valueText={`${fmt(v)}%`}
      measureLocation={ProgressMeasureLocation.outside} label={`${fmt(v)}%`} variant={v >= warnAt ? ProgressVariant.warning : undefined} />
  );
}

export interface Metric { label: string; value: React.ReactNode; note?: React.ReactNode; tone?: KpiTone; href: string }

export function MetricList({ items, className }: { items: Metric[]; className?: string }) {

  return (
    <DataList aria-label="Figures" isCompact className={cx("hcc-metrics", className)}>
      {items.map((m) => (
        <DataListItem key={m.label} className="hcc-metric">
          <DataListItemRow>
            <DataListItemCells dataListCells={[
              <DataListCell key="l" className="hcc-metric-label"><Link href={m.href} className="hcc-stretch">{m.label}</Link></DataListCell>,
              <DataListCell key="n" isFilled={false} className={cx("hcc-metric-note", TEXT[m.tone ?? "neutral"])}>{m.note}</DataListCell>,
              <DataListCell key="v" isFilled={false} alignRight className="hcc-metric-value">{m.value}</DataListCell>,
            ]} />
          </DataListItemRow>
        </DataListItem>
      ))}
    </DataList>
  );
}

export interface BarListItem {

  key?: string;
  label: React.ReactNode;
  value: number;

  icon?: React.ReactNode;

  extra?: React.ReactNode;
  href?: string;

  tone?: KitFill;
}

export function BarList({ items, total, label }: { items: BarListItem[]; total: number; label?: string }) {

  return (
    <ul aria-label={label} className="hcc-barlist">
      {items.map((it, i) => {
        const pct = total ? Math.round((it.value / total) * 100) : 0;
        const name = <span className="hcc-barlist-name">{it.icon}<span className="hcc-truncate">{it.label}</span>{it.extra}</span>;
        return (
          <li key={it.key ?? i}>
            <Progress size={ProgressSize.sm} value={pct} className="hcc-barlist-row" data-tone={it.tone ?? "quiet"}
              title={it.href ? <Link href={it.href} className="hcc-barlist-link">{name}</Link> : name}
              label={<span className="hcc-barlist-measure"><span className="hcc-barlist-num">{fmt(it.value)}</span><span className="hcc-barlist-pct">{pct}%</span></span>}
              valueText={`${fmt(it.value)}, ${pct}%`} />
          </li>
        );
      })}
    </ul>
  );
}

export function CardTabs({ base, query, param = "tab", value, tabs }: {
  base: string; query: Record<string, string | string[] | undefined>; param?: string; value: string;
  tabs: { id: string; label: string; count?: number }[];
}) {
  const href = (id: string) => {
    const q = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => typeof v === "string" && k !== param && q.set(k, v));
    if (id !== tabs[0].id) q.set(param, id);
    const str = q.toString();
    return str ? `${base}?${str}` : base || "?";
  };
  return (
    <TabLinks value={value} tabs={tabs.map((t) => ({ id: t.id, label: t.label, href: href(t.id), count: t.count === undefined ? undefined : fmt(t.count) }))} />
  );
}

export function RecordGrid({ main, side }: { main: React.ReactNode; side: React.ReactNode }) {
  return (
    <Grid hasGutter className="hcc-record">
      <GridItem xl={8} className="hcc-record-col">{main}</GridItem>
      <GridItem xl={4} className="hcc-record-col">{side}</GridItem>
    </Grid>
  );
}

export function DetailList({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <DescriptionList isHorizontal isCompact className="hcc-details">
      {items.map(([k, v]) => (
        <DescriptionListGroup key={k}><DescriptionListTerm>{k}</DescriptionListTerm><DescriptionListDescription>{v}</DescriptionListDescription></DescriptionListGroup>
      ))}
    </DescriptionList>
  );
}

export function Ring({ pct, label, hint, warnAt = 85, unit = "used" }: { pct: number | null; label: string; hint?: React.ReactNode; warnAt?: number; unit?: string }) {

  const known = pct !== null && Number.isFinite(pct);
  const v = known ? Math.min(100, Math.max(0, pct)) : 0;
  const c = 2 * Math.PI * 34;
  return (
    <figure className={s.ring}>
      <span className={s.ringDial}>
        <svg viewBox="0 0 80 80" className={s.ringSvg} aria-hidden>
          <circle cx="40" cy="40" r="34" fill="none" strokeWidth="7" strokeDasharray={known ? undefined : "2 6"} className={s.ringTrack} />
          {known && <circle cx="40" cy="40" r="34" fill="none" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} className={cx(v >= warnAt ? s.ringFillWarn : s.ringFill, "t-gauge")} />}
        </svg>
        <span className={s.ringMid}>
          {known ? <span className={s.ringPct}>{`${Math.round(pct)}%`}</span> : <span className={s.ringNone}>No data</span>}
          {known && <span className={s.ringUnit}>{unit}</span>}
        </span>
      </span>
      <figcaption className={s.ringCap}>
        <span className={s.ringLabel}>{label}</span>
        {hint && <span className={s.ringHint}>{hint}</span>}
      </figcaption>
    </figure>
  );
}

export function KitTable({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className={s.tableWrap}><PfTable aria-label={label} variant="compact" className="pfk-kit-table">{children}</PfTable></div>;
}

export const kitTableClass = "pf-v6-c-table pf-m-compact pfk-kit-table";
export const numCell = s.num;

export function Cell2({ children, detail }: { children: React.ReactNode; detail?: React.ReactNode }) {
  return <span className={s.cell2}><span>{children}</span>{detail && <span className={s.cell2Sub}>{detail}</span>}</span>;
}
