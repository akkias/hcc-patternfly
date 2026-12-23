import type React from "react";
import { Card, KpiRow, RecordGrid } from "./kit";
import s from "./kit.module.css";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

export function Bone({ w = "100%", shape, className, style }: { w?: string; shape?: "block" | "pill"; className?: string; style?: React.CSSProperties }) {
  return <span aria-hidden className={cx("skel", className)} data-shape={shape} style={{ width: w, ...style }} />;
}

const W = [62, 44, 71, 53, 38, 66, 48, 57];
const w = (i: number, scale = 1) => `${Math.round(W[i % W.length] * scale)}%`;

export function SkeletonPage({ children, label = "Loading", className }: { children: React.ReactNode; label?: string; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={cx("skel-page", className)}>
      <div aria-hidden inert>{children}</div>
    </div>
  );
}

export function SkeletonHeader({ title, meta = true, actions = 0 }: { title?: React.ReactNode; meta?: boolean | number; actions?: number }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-(--page-gutter) pt-6 pb-4">
      <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-2">
        <h1 aria-hidden data-skel-title className="text-2xl leading-tight font-semibold tracking-tight">{title ?? <Bone w="14rem" />}</h1>
        {meta !== false && (
          <div className="text-muted-foreground">
            {Array.from({ length: typeof meta === "number" ? meta : 1 }, (_, i) => <div key={i}><Bone w={i ? "18rem" : "24rem"} /></div>)}
          </div>
        )}
      </div>
      {actions > 0 && (
        <div className="flex shrink-0 items-center gap-2">
          {Array.from({ length: actions }, (_, i) => <Bone key={i} shape="pill" w="7rem" style={{ height: "2rem" }} />)}
        </div>
      )}
    </header>
  );
}

export function SkeletonKpi({ foot, line, bar, sub, legend }: { foot?: boolean; line?: boolean; bar?: boolean; sub?: boolean; legend?: boolean }) {
  return (
    <div className={cx("elev-card", s.kpi)}>
      <span className={s.kpiBody}>
        <span className={s.kpiHead}>
          <span className="icon-tile"><Bone style={{ width: "1rem", height: "1rem" }} /></span>
          <span className={s.kpiHeadText}><span className={s.kpiTitleRow}><span className={s.kpiLabel} style={{ width: "9rem" }}><Bone /></span></span>{sub && <span className={s.kpiSub} style={{ width: "7rem" }}><Bone /></span>}</span>
        </span>
        <span className={s.kpiFigWrap}>
          <span className={s.kpiFig}><span className={cx("numeral", s.kpiValue)}><Bone w="2.5ch" /></span></span>
          {line && <span className={s.kpiLine}><Bone w="8rem" /></span>}
        </span>
        {bar && !legend && <span aria-hidden className={s.bar}><span className="skel" data-shape="block" /></span>}
        {bar && legend && (
          <span className="flex flex-col gap-2">
            <span aria-hidden className={s.bar}><span className="skel" data-shape="block" /></span>
            <span className={s.kpiLine}><Bone w="12rem" /></span>
          </span>
        )}
      </span>
      {foot && <span className={s.kpiFoot}><span className={s.kpiFootText} style={{ width: "6rem" }}><Bone /></span></span>}
    </div>
  );
}

export type SkeletonCol = { w: number; align?: "end"; two?: boolean; check?: boolean; more?: boolean };

export function SkeletonTable({ cols, rows = 8, two = true }: { cols: SkeletonCol[]; rows?: number; two?: boolean }) {
  const total = cols.reduce((n, c) => n + c.w, 0);
  return (
    <div className="min-w-0 overflow-hidden">
      <table aria-hidden className="w-full table-fixed text-sm">
        <colgroup>{cols.map((c, i) => <col key={i} style={{ width: `${(c.w / total) * 100}%` }} />)}</colgroup>
        <thead>
          <tr>{cols.map((c, i) => <th key={i} className={c.align === "end" ? "text-right" : "text-left"}>{c.check ? <CheckBone /> : c.more ? null : <Bone w={`${Math.min(70, 30 + (i * 13) % 40)}%`} />}</th>)}</tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, r) => (
            <tr key={r} data-two={two || undefined}>
              {cols.map((c, i) => (
                <td key={i} className={c.align === "end" ? "text-right" : undefined}>
                  {c.check ? <CheckBone /> : c.more ? null : c.two && two ? (
                    <span className="flex flex-col">
                      <span><Bone w={w(r + i, 1.1)} /></span>
                      <span className="text-xs"><Bone w={w(r + i + 3, 0.8)} /></span>
                    </span>
                  ) : (
                    <Bone w={c.align === "end" ? `${18 + ((r + i) % 3) * 8}%` : w(r * 3 + i)} />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const CheckBone = () => <Bone style={{ width: "1rem", height: "1rem" }} />;

export type ListShape = { cols: SkeletonCol[]; toolbar?: boolean; pager?: boolean; two?: boolean; summary?: boolean; actions?: number; rows?: number };

export function ListSkeleton({ title, shape }: { title?: React.ReactNode; shape: ListShape }) {
  const { cols, toolbar, pager, two = true, summary = true, actions = 0, rows = 10 } = shape;
  return (
    <SkeletonPage label={typeof title === "string" ? `Loading ${title}` : "Loading"}>
      <div className="px-(--page-gutter) pt-6 pb-10">
        <Card
          flush
          level={1}
          data-list-card
          title={title ?? <Bone w="10rem" />}
          subtitle={summary ? <Bone w="22rem" /> : undefined}
          action={actions > 0 ? <span className="flex items-center gap-2">{Array.from({ length: actions }, (_, i) => <Bone key={i} shape="pill" w={i ? "8rem" : "4.5rem"} style={{ height: "2rem" }} />)}</span> : undefined}
        >
          {toolbar && (
            <div data-list-toolbar>
              <div className="flex items-center gap-3">
                <Bone shape="pill" w="18rem" style={{ height: "2rem" }} />
                <Bone shape="pill" w="4.5rem" style={{ height: "2rem" }} />
                <span className="ml-auto text-sm"><Bone w="5rem" /></span>
              </div>
            </div>
          )}
          <SkeletonTable cols={cols} rows={rows} two={two} />
          {pager && (
            <div data-skel-foot className="text-sm">
              <Bone w="8rem" />
              <Bone shape="pill" w="9rem" style={{ height: "2rem" }} />
            </div>
          )}
        </Card>
      </div>
    </SkeletonPage>
  );
}

function MainCard({ tabs, rows = 4, sub }: { tabs?: number; rows?: number; sub?: boolean }) {
  return (
    <Card title={<Bone w="9rem" />} subtitle={sub ? <Bone w="12rem" /> : undefined} flush>
      {tabs ? (
        <nav aria-hidden className={s.tabs} style={{ overflow: "hidden" }}>
          {Array.from({ length: tabs }, (_, i) => <span key={i} className={s.tab}><Bone w={i ? "3.5rem" : "11rem"} /></span>)}
        </nav>
      ) : null}
      <SkeletonTable cols={[{ w: 6, two: true }, { w: 2 }, { w: 2, align: "end" }, { w: 2, align: "end" }]} rows={rows} />
    </Card>
  );
}
function SideCard({ rows = 6, sub }: { rows?: number; sub?: boolean }) {
  return (
    <Card title={<Bone w="5rem" />} subtitle={sub ? <Bone w="8rem" /> : undefined} flush>
      <dl className={s.dl}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className={s.dlRow}><dt><Bone w={`${4 + (i % 3)}rem`} /></dt><dd className="w-1/2"><Bone w={w(i, 0.9)} /></dd></div>
        ))}
      </dl>
    </Card>
  );
}

export function RecordSkeleton({ kpis = 3 }: { kpis?: number }) {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <div className="flex flex-col gap-4 px-(--page-gutter) pb-10">
        <KpiRow>{Array.from({ length: kpis }, (_, i) => <SkeletonKpi key={i} line={i === kpis - 1} />)}</KpiRow>
        <RecordGrid main={<MainCard tabs={2} rows={3} />} side={<SideCard />} />
      </div>
    </SkeletonPage>
  );
}

type KpiDress = { line?: boolean; bar?: boolean; sub?: boolean };

export function OverviewSkeleton({ title, kpis = 4, record = "split", dress }: { title?: React.ReactNode; kpis?: number; record?: "split" | "full" | "none"; dress?: KpiDress }) {
  return (
    <SkeletonPage label={typeof title === "string" ? `Loading ${title}` : "Loading"}>
      <SkeletonHeader title={title} />
      <div className="flex flex-col gap-4 px-(--page-gutter) pb-10">
        <KpiRow>{Array.from({ length: kpis }, (_, i) => <SkeletonKpi key={i} foot {...(i === kpis - 1 ? dress : dress?.sub ? { sub: true } : undefined)} />)}</KpiRow>
        {record === "split" && <RecordGrid main={<MainCard rows={5} sub />} side={<SideCard rows={4} sub />} />}
        {record === "full" && <MainCard rows={5} sub />}
      </div>
    </SkeletonPage>
  );
}

export function OperationsSkeleton() {
  return (
    <SkeletonPage label="Loading operations">
      <div className="mx-auto w-full max-w-(--content-max-w) px-(--page-gutter) pt-6 pb-12">
        <header className="flex items-end justify-between gap-4 pb-5">
          <div className="min-w-0">
            <h1 data-skel-title className="text-xl font-semibold tracking-tight">Operations</h1>
            <p className="text-muted-foreground"><Bone w="24rem" /></p>
          </div>
          <Bone shape="pill" w="10rem" style={{ height: "2.25rem" }} />
        </header>
        <div className="grid grid-cols-1 gap-4">
          <KpiRow>{Array.from({ length: 4 }, (_, i) => <SkeletonKpi key={i} sub line bar legend foot />)}</KpiRow>
          <KpiRow>{Array.from({ length: 4 }, (_, i) => <SkeletonKpi key={i} sub line bar foot />)}</KpiRow>
          <div className="grid grid-cols-1 items-stretch gap-4 @4xl:grid-cols-3">
            <SkeletonKpi sub line bar foot />
            {[0, 1].map((i) => (
              <Card key={i} title={<Bone w="7rem" />} subtitle={<Bone w="11rem" />} style={{ minHeight: "23rem" }}>
                <div className="flex flex-col gap-4 text-sm">{Array.from({ length: 5 }, (_, r) => <span key={r}><Bone w={w(r + i, 1.2)} /></span>)}</div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}

export function TilesSkeleton({ title, tiles = 6 }: { title?: React.ReactNode; tiles?: number }) {
  return (
    <SkeletonPage>
      <SkeletonHeader title={title} />
      <div className="flex flex-col gap-8 px-(--page-gutter) pb-10">
        <div className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-3">
          {Array.from({ length: tiles }, (_, i) => (
            <div key={i} className={cx("elev-card", s.tile)}><span className={s.tileText}><span className={s.tileTitle}><span className={s.tileLink} style={{ width: w(i, 0.6) }}><Bone /></span></span></span></div>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}

export function GuideSkeleton({ title, tabs = 0, steps = 5 }: { title?: React.ReactNode; tabs?: number; steps?: number }) {
  return (
    <SkeletonPage>
      <SkeletonHeader title={title} meta={2} actions={1} />
      {tabs > 0 && (
        <div className="border-b px-(--page-gutter)">
          <div className="flex h-10 items-center gap-6">{Array.from({ length: tabs }, (_, i) => <Bone key={i} w={i ? "4rem" : "5rem"} />)}</div>
        </div>
      )}
      <div className="@container px-(--page-gutter) pt-4 pb-10">
        <div className="grid grid-cols-1 items-start gap-4 @5xl:grid-cols-[minmax(0,1fr)_20rem]">
          <Card title={<Bone w="10rem" />} subtitle={<Bone w="14rem" />} flush>
            <ol aria-hidden>
              {Array.from({ length: steps }, (_, i) => (
                <li key={i} className="px-1 py-1">
                  <span className="flex items-center gap-3 px-4 py-2">
                    <Bone shape="pill" style={{ width: "2.5rem", height: "2.5rem", flexShrink: 0 }} />
                    <span className="grid min-w-0 flex-1 gap-1">
                      <span><Bone w={w(i, 0.6)} /></span>
                      <span className="text-xs"><Bone w={w(i + 2, 0.5)} /></span>
                    </span>
                    <Bone shape="pill" w="5.5rem" style={{ height: "1.5rem", flexShrink: 0 }} />
                    <Bone shape="pill" style={{ width: "1.75rem", height: "1.75rem", flexShrink: 0 }} />
                  </span>
                </li>
              ))}
            </ol>
          </Card>
          <Card title={<Bone w="6rem" />} flush>
            <ul aria-hidden className="rows">{Array.from({ length: 3 }, (_, i) => <li key={i} className="flex items-center text-sm"><Bone w={w(i + 1, 0.9)} /></li>)}</ul>
          </Card>
        </div>
      </div>
    </SkeletonPage>
  );
}

export function LeafSkeleton({ title }: { title?: React.ReactNode }) {
  return (
    <SkeletonPage>
      <SkeletonHeader title={title} meta={false} />
    </SkeletonPage>
  );
}

const LISTS: Record<string, { title: string; shape: ListShape }> = {
  "rhel:inventory/systems": { title: "Systems", shape: { toolbar: true, pager: true, actions: 2, cols: [{ w: 32, check: true }, { w: 218, two: true }, { w: 184, two: true }, { w: 236, two: true }, { w: 170 }, { w: 187 }, { w: 188, align: "end" }, { w: 92, align: "end" }, { w: 48, more: true }] } },
  "rhel:advisor/recommendations": { title: "Recommendations", shape: { toolbar: true, cols: [{ w: 876, two: true }, { w: 181 }, { w: 148, align: "end" }, { w: 149, align: "end" }] } },
  "rhel:vulnerability/cves": { title: "CVEs", shape: { cols: [{ w: 245, two: true }, { w: 688 }, { w: 201 }, { w: 95, align: "end" }, { w: 126, align: "end" }] } },
  "openshift:clusters": { title: "Clusters", shape: { toolbar: true, cols: [{ w: 301, two: true }, { w: 520 }, { w: 259 }, { w: 118, align: "end" }, { w: 156, align: "end" }] } },
  "openshift:vulnerability/cves": { title: "CVEs", shape: { cols: [{ w: 245, two: true }, { w: 689 }, { w: 201 }, { w: 95, align: "end" }, { w: 124, align: "end" }] } },
  "ansible:analytics/job-explorer": { title: "Job explorer", shape: { toolbar: true, pager: true, cols: [{ w: 698, two: true }, { w: 247 }, { w: 216 }, { w: 192, align: "end" }] } },
  "acs:instances": { title: "ACS instances", shape: { summary: false, two: false, rows: 3, cols: [{ w: 469 }, { w: 296 }, { w: 378 }, { w: 221 }] } },
};
const OVERVIEWS: Record<string, { title: string; kpis: number; record: "split" | "full" | "none"; dress?: KpiDress }> = {
  rhel: { title: "Red Hat Enterprise Linux", kpis: 4, record: "split", dress: { line: true, bar: true } },
  openshift: { title: "OpenShift", kpis: 3, record: "none" },
  ansible: { title: "Ansible Automation Platform", kpis: 2, record: "full", dress: { sub: true, line: true, bar: true } },
};

export function ServiceSkeleton({ pathname }: { pathname: string }) {
  const [, service = "", ...rest] = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  const sub = rest.join("/");
  if (!sub) {
    const o = OVERVIEWS[service];
    return o ? <OverviewSkeleton title={o.title} kpis={o.kpis} record={o.record} dress={o.dress} /> : <TilesSkeleton />;
  }
  if (sub === "get-started") return <GuideSkeleton />;
  for (const [key, list] of Object.entries(LISTS)) {
    const [svc, leaf] = key.split(":");
    if (svc !== service || (sub !== leaf && !sub.startsWith(`${leaf}/`))) continue;
    return sub === leaf ? <ListSkeleton title={list.title} shape={list.shape} /> : <RecordSkeleton />;
  }
  return <LeafSkeleton />;
}
