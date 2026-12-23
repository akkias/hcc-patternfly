"use client";

import type React from "react";
import { Button as PfButton } from "@patternfly/react-core";
import { Button } from "@shared/ui/button";
import css from "./button-matrix.module.css";
import { ArrowRightIcon, EllipsisHIcon, PlusIcon } from "@shared/pf/pf-icons";

type V = "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
const VARIANTS: [V, string, string][] = [
  ["default", "Primary", "PatternFly primary"],
  ["secondary", "Secondary", "PatternFly secondary"],
  ["outline", "Outline", "PatternFly tertiary"],
  ["ghost", "Ghost", "PatternFly plain"],
  ["destructive", "Delete", "PatternFly secondary, danger"],
  ["link", "Link", "PatternFly link"],
];
const SIZES = [["xs", "Extra small", "28"], ["sm", "Small", "28"], ["md", "Medium", "32"], ["default", "Default", "36"], ["lg", "Large", "40"]] as const;
const ICON_SIZES = { xs: "icon-xs", sm: "icon-sm", md: "icon-md", default: "icon", lg: "icon-lg" } as const;

type BtnProps = React.ComponentProps<typeof Button> & { isLoading?: boolean; isClicked?: boolean };
const B = Button as React.ComponentType<BtnProps>;

function Grid({ cols, rows }: { cols: string[]; rows: { head: React.ReactNode; cells: React.ReactNode[] }[] }) {
  return (
    <div className={css.scroll}>
      <table className={css.grid}>
        <thead><tr><th scope="col"><span className="sr-only">Variant</span></th>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}><th scope="row">{r.head}</th>{r.cells.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const head = (name: string, pf: string) => <span className={css.head}><b>{name}</b><span>{pf}</span></span>;

export function ButtonSizes() {
  return (
    <Grid
      cols={SIZES.map(([, n, px]) => `${n} ${px}px`)}
      rows={VARIANTS.map(([v, name, pf]) => ({
        head: head(name, pf),
        cells: SIZES.map(([z]) => <B key={z} variant={v} size={z} type="button">{name}</B>),
      }))}
    />
  );
}

export function IconButtonSizes() {
  return (
    <Grid
      cols={SIZES.map(([, n, px]) => `${n} ${px}px`)}
      rows={VARIANTS.filter(([v]) => v !== "link").map(([v, name, pf]) => ({
        head: head(name, pf),
        cells: SIZES.map(([z]) => <B key={z} variant={v} size={ICON_SIZES[z]} type="button" aria-label={`${name}, more actions`}><EllipsisHIcon /></B>),
      }))}
    />
  );
}

export function ButtonStates() {
  const cols = ["Rest", "Hover", "Focus", "Pressed", "Disabled", "Loading", "Icon at the start", "Icon at the end"];
  return (
    <Grid
      cols={cols}
      rows={VARIANTS.map(([v, name, pf]) => ({
        head: head(name, pf),
        cells: [
          <B key="r" variant={v} type="button">{name}</B>,
          <B key="h" variant={v} type="button" className="pfk-force-hover" tabIndex={-1}>{name}</B>,
          <B key="f" variant={v} type="button" className="pfk-force-focus" tabIndex={-1}>{name}</B>,
          <B key="p" variant={v} type="button" isClicked tabIndex={-1}>{name}</B>,
          <B key="d" variant={v} type="button" disabled>{name}</B>,
          <B key="l" variant={v} type="button" isLoading {...({ spinnerAriaValueText: "Loading" } as object)}>{name}</B>,
          <B key="s" variant={v} type="button"><PlusIcon data-icon="inline-start" />{name}</B>,
          <B key="e" variant={v} type="button">{name}<ArrowRightIcon data-icon="inline-end" /></B>,
        ],
      }))}
    />
  );
}

export function ButtonExtras() {
  return (
    <div className={css.extras}>
      <PfButton variant="primary" isDanger className="pfk-btn">Delete, filled</PfButton>
      <PfButton variant="warning" className="pfk-btn">Warning</PfButton>
      <PfButton variant="link" isInline className="pfk-btn">Inline link</PfButton>
      <PfButton variant="link" isInline isDanger className="pfk-btn">Inline danger link</PfButton>
      <PfButton variant="control" className="pfk-btn">Control</PfButton>
      <PfButton variant="primary" isBlock className={`pfk-btn ${css.block}`}>Full width</PfButton>
      <PfButton variant="secondary" className="pfk-btn" countOptions={{ count: 7, isRead: true }}>With a count</PfButton>
    </div>
  );
}
