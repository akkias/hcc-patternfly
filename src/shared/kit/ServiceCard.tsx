import type React from "react";
import { DescriptionList, DescriptionListDescription, DescriptionListGroup, DescriptionListTerm } from "@patternfly/react-core";
import { AppTile, BannerCard } from "./Banner";
import { shapeFor } from "./banner-util";
import s from "./service-card.module.css";
import { Bone, SkeletonPage } from "./skeletons";
import { ArrowRightIcon } from "@shared/pf/pf-icons";

export type ServiceHue = "blue" | "teal" | "green" | "yellow" | "gray";

export function ServiceCard({ id, href, onClick, tone, name, fullName, group, logo, description, live, star, action, size = "compact" }: {
  size?: "lead" | "compact";

  id: string;
  href?: string; onClick?: () => void; tone: ServiceHue; name: React.ReactNode; logo?: React.ReactNode; description: React.ReactNode;

  fullName?: string;

  group: React.ReactNode;

  live?: { figure: React.ReactNode; visual?: React.ReactNode; facts?: React.ReactNode };
  star?: React.ReactNode;

  action?: React.ReactNode;
}) {
  return (
    <BannerCard
      href={href}
      onNavigate={onClick}
      hue={tone}
      shape={shapeFor(id)}
      layout={size === "lead" ? "stack" : "compact"}
      artSize={size === "lead" ? "sm" : undefined}
      art={<AppTile size={size === "lead" ? "md" : "sm"}>{logo}</AppTile>}
      eyebrow={group}
      title={<span className={s.name} title={fullName && fullName !== name ? fullName : undefined}>{name}{href && !action && <ArrowRightIcon aria-hidden />}</span>}
      text={description}
      extra={live && <div className={`${s.tone} ${s.live}`} data-tone={tone}>{live.figure}{live.visual && <span className={s.visual} data-size={size}>{live.visual}</span>}{live.facts}</div>}
      corner={star}
      actions={action}
    />
  );
}

export function ServiceCardSkeleton({ i = 0, live, size }: { i?: number; live?: "bars" | "seg"; size?: "lead" | "compact" }) {
  return (
    <ServiceCard
      id={String(i)}
      tone="gray"
      size={size}
      group={<Bone w="5rem" />}
      name={<Bone w={`${[8, 6, 9, 7][i % 4]}rem`} />}
      description={live ? <><Bone w="95%" /><br /><Bone w="60%" /></> : <Bone w="80%" />}
      live={live && {
        figure: <span className={s.figure}><b><Bone w="3ch" /></b><Bone w="4rem" /></span>,
        visual: live === "bars" ? <span className={s.bars}>{[100, 90, 70, 100, 100, 80, 45].map((h, k) => <Bone key={k} shape="block" style={{ flex: 1, height: `${h}%` }} />)}</span> : <span className={s.seg} />,
        facts: <Facts wide={i === 0 && size === "lead"} items={Array.from({ length: i === 0 && size === "lead" ? 6 : 3 }, (_, k) => ({ label: <Bone w={`${[7, 6, 5][k % 3]}rem`} />, value: <Bone w="2rem" /> }))} />,
      }}
      star={<Bone shape="pill" style={{ width: "1.75rem", height: "1.75rem" }} />}
      action={live ? undefined : <Bone shape="pill" style={{ width: "4rem", height: "1.75rem" }} />}
    />
  );
}

export const Figure = ({ value, label }: { value: React.ReactNode; label: React.ReactNode }) => (
  <span className={s.figure}><b>{value}</b>{label}</span>
);

export const SegBar = ({ parts, label }: { parts: { value: number; className?: string }[]; label?: string }) => {
  const total = parts.reduce((n, p) => n + p.value, 0) || 1;
  return (
    <span className={s.seg} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {parts.filter((p) => p.value > 0).map((p, i) => <span key={i} className={`${p.className ?? s.segQuiet} t-gauge`} style={{ width: `${(p.value / total) * 100}%` }} />)}
    </span>
  );
};

export const Bars = ({ values, label }: { values: number[]; label?: string }) => {
  const max = Math.max(1, ...values);
  return (
    <span className={s.bars} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {values.map((v, i) => <span key={i} className="t-gauge" data-strong={i === values.length - 1 || undefined} style={{ height: `${Math.max(6, (v / max) * 100)}%` }} />)}
    </span>
  );
};

export const Facts = ({ items, wide }: { items: { lead?: React.ReactNode; label: React.ReactNode; value: React.ReactNode }[]; wide?: boolean }) => (
  <DescriptionList isHorizontal isCompact className={s.facts} data-wide={wide || undefined}>
    {items.map((it, i) => <DescriptionListGroup key={i}><DescriptionListTerm>{it.label}</DescriptionListTerm><DescriptionListDescription>{it.lead}{it.value}</DescriptionListDescription></DescriptionListGroup>)}
  </DescriptionList>
);

export const serviceCardStyles = s;

export function ServicesSkeleton({ tabs = ["All", "In use", "Not set up", "Starred"], cards = 7, fresh = 6 }: { tabs?: string[]; cards?: number | ("bars" | "seg")[]; fresh?: number }) {

  const kinds = typeof cards === "number" ? Array.from({ length: cards }, () => "seg" as const) : cards;
  return (
    <SkeletonPage label="Loading all services">
      <div className="mx-auto w-full max-w-(--content-max-w) px-(--page-gutter) pt-6 pb-12">
        <header className="flex flex-col gap-6 pb-8">
          <div className="min-w-0">
            <p className="eyebrow">Console</p>
            <h1 data-skel-title className="mt-1 text-2xl font-semibold tracking-tight">All services</h1>
            <p className="mt-1 text-muted-foreground"><Bone w="26rem" /></p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div data-seg className={`inline-flex ${s.tabs}`}>
              {tabs.map((t, i) => <button key={t} type="button" aria-pressed={i === 0}>{t} <span><Bone w="1ch" /></span></button>)}
            </div>
            <Bone shape="pill" className="max-w-xs" style={{ height: "2rem", width: "20rem" }} />
          </div>
        </header>
        <div className="flex flex-col gap-10">
          <section>
            <h2 className="mb-4 text-lg font-semibold">In use</h2>
            <div className={s.tiers}>
              <ul className={s.lead}>
                {kinds.slice(0, 3).map((kind, i) => <li key={i} className="min-w-0"><ServiceCardSkeleton i={i} live={kind} size="lead" /></li>)}
              </ul>
              <ul className={s.more}>
                {kinds.slice(3).map((kind, i) => <li key={i} className="min-w-0"><ServiceCardSkeleton i={i} live={kind} /></li>)}
              </ul>
            </div>
          </section>
          <section>
            <h2 className="mb-4 text-lg font-semibold">Not set up</h2>
            <ul className={s.notSetUp}>
              {Array.from({ length: fresh }, (_, i) => <li key={i} className="min-w-0"><ServiceCardSkeleton i={i} /></li>)}
            </ul>
          </section>
        </div>
      </div>
    </SkeletonPage>
  );
}
