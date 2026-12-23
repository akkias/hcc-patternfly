import type React from "react";
import { PageHeader } from "@shared/kit/PageHeader";
import { Card, CardLink, CardTile, KpiRow, RecordGrid } from "@shared/kit/kit";

export function PageHead({ title, eyebrow, meta, actions }: { title: React.ReactNode; eyebrow?: React.ReactNode; meta?: React.ReactNode; actions?: React.ReactNode }) {

  return (
    <div className="px-(--page-gutter) pt-6 pb-4">
      <PageHeader titleId="page-title" title={title} eyebrow={eyebrow} summary={meta} buttons={actions} sticky={false} />
    </div>
  );
}

export function RecordHeader({ status, title, mono, meta, primary, secondary }: {

  status?: React.ReactNode;
  title: React.ReactNode;

  mono?: boolean;

  meta?: React.ReactNode;
  primary?: React.ReactNode;
  secondary?: React.ReactNode;
}) {
  return (
    <PageHead
      eyebrow={status ? <span className="flex flex-wrap items-center gap-2">{status}</span> : undefined}
      title={mono ? <span className="font-mono">{title}</span> : title}
      meta={meta}
      actions={primary || secondary ? <>{secondary}{primary}</> : undefined}
    />
  );
}

export interface QuickLink {
  href: string;
  label: string;

  description: string;
  icon?: React.ReactNode;
}

export function ServiceOverview({ title, meta, actions, kpis, attention, side, links, empty }: {
  title: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;

  kpis?: React.ReactNode;

  attention?: { title: string; subtitle?: React.ReactNode; count?: number; all?: { href: string; label: string }; children: React.ReactNode; id?: string };

  side?: React.ReactNode;
  links: QuickLink[];

  empty?: React.ReactNode;
}) {
  const list = attention && (
    <Card flush title={attention.title} count={attention.count} subtitle={attention.subtitle} id={attention.id ?? "needs-attention"} action={attention.all && <CardLink href={attention.all.href}>{attention.all.label}</CardLink>}>
      {attention.children}
    </Card>
  );
  return (
    <>
      <PageHead title={title} meta={meta} actions={actions} />
      <div className="flex flex-col gap-4 px-(--page-gutter) pb-10">
        {empty ?? (
          <>
            {kpis && <KpiRow>{kpis}</KpiRow>}
            {list && (side ? <RecordGrid main={list} side={side} /> : list)}
          </>
        )}
        {links.length > 0 && (
          <section aria-labelledby="quick-links" className="flex flex-col gap-3">
            <h2 id="quick-links" className="section-title">Quick links</h2>
            <div className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-3">
              {links.map((l) => (
                <CardTile key={l.href} href={l.href} icon={l.icon} title={l.label} description={l.description} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
