"use client";

import { useEffect, useState } from "react";
import type { CheckSection } from "@shared/ComponentCheck";
import { Button } from "@shared/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@shared/ui/toggle-group";
import s from "./demos-base.module.css";

const CORNERS = [
  ["--pf-t--global--border--radius--large", "Large", "Dialogs, drawers"],
  ["--pf-t--global--border--radius--medium", "Medium", "Cards, menus, popovers, alerts, toasts"],
  ["--pf-t--global--border--radius--small", "Small", "Fields, icon buttons, menu items"],
  ["--pf-t--global--border--radius--tiny", "Tiny", "Key hints, alert actions, check boxes"],
  ["--pf-t--global--border--radius--pill", "Pill", "Buttons, button groups, labels"],
] as const;

const CORNER_TOKENS = CORNERS.map((c) => c[0]);

function useTokenPx(names: readonly string[]) {
  const [v, setV] = useState<Record<string, string>>({});
  useEffect(() => {
    const cs = getComputedStyle(document.documentElement);
    const rem = parseFloat(cs.fontSize) || 16;
    const out: Record<string, string> = {};
    for (const n of names) {
      const raw = cs.getPropertyValue(n).trim();
      const px = raw.endsWith("rem") ? parseFloat(raw) * rem : parseFloat(raw);
      out[n] = !Number.isFinite(px) ? raw : px >= 999 ? "Full" : `${Math.round(px)}px`;
    }
    setV(out);
  }, [names]);
  return v;
}

const Corners = () => {
  const px = useTokenPx(CORNER_TOKENS);
  return (
    <div className={s.corners}>
      {CORNERS.map(([token, name, use]) => (
        <div key={token} className={s.corner}><span className={s.swatch} style={{ borderRadius: `var(${token})` }}>{name} {px[token]}</span><code>{token.replace("--pf-t--global--border--", "")}</code><span className={s.muted}>{use}</span></div>
      ))}
    </div>
  );
};
const Nested = () => (
  <div className={s.corners}>
    <div className={s.nest}><span className={s.nestIn}>Inner corner = outer corner less the padding</span></div>
    <div className={s.nest}><span className={s.nestIn} data-wrong>Not this: the same corner inside and out</span></div>
  </div>
);

const TYPE = [
  ["Page title", "Red Hat Display", "--pf-t--global--font--size--heading--h1", "heading", "--pf-t--global--font--weight--heading--default"],
  ["Section title", "Red Hat Display", "--pf-t--global--font--size--heading--h3", "heading", "--pf-t--global--font--weight--heading--default"],
  ["Card title", "Red Hat Text", "--pf-t--global--font--size--body--lg", "body", "--pf-t--global--font--weight--body--bold"],
  ["Body", "Red Hat Text", "--pf-t--global--font--size--body--default", "body", "--pf-t--global--font--weight--body--default"],
  ["Small", "Red Hat Text", "--pf-t--global--font--size--body--sm", "body", "--pf-t--global--font--weight--body--default"],
] as const;

function TypeRow({ name, family, size, kind, weight }: { name: string; family: string; size: string; kind: string; weight: string }) {
  const [m, setM] = useState("");
  const ref = (el: HTMLSpanElement | null) => {
    if (!el || m) return;
    const cs = getComputedStyle(el);
    setM(`${Math.round(parseFloat(cs.fontSize))} / ${Math.round(parseFloat(cs.lineHeight))}px, weight ${cs.fontWeight}`);
  };
  return (
    <div className={s.typeRow}>
      <span ref={ref} style={{ fontFamily: `var(--pf-t--global--font--family--${kind === "heading" ? "heading" : "body"})`, fontSize: `var(${size})`, lineHeight: `var(--pf-t--global--font--line-height--${kind})`, fontWeight: `var(${weight})` }}>{name}</span>
      <span className={s.muted}>{family}, {m}</span>
    </div>
  );
}
const TypeScale = () => <div className={s.typeScale}>{TYPE.map(([n, f, z, k, w]) => <TypeRow key={n} name={n} family={f} size={z} kind={k} weight={w} />)}</div>;

const LANES = [
  ["Fast", "150 ms", "--motion-fast", "--motion-ease", "Hover, colour"],
  ["Standard", "200 ms", "--motion-standard", "--motion-ease-enter", "Menus, dialogs, tabs"],
  ["Considered", "360 ms", "--motion-considered", "--motion-ease-enter", "Side panels, toasts"],
  ["Exit", "140 ms", "--motion-exit", "--motion-ease-exit", "Anything leaving"],
] as const;

function Motion() {
  const [go, setGo] = useState(false);
  return (
    <div className={s.motion} data-go={go || undefined}>
      {LANES.map(([name, ms, dur, ease, use]) => (
        <div key={name} className={s.track}>
          <span><b>{name}</b> {ms}</span>
          <span className={s.lane} style={{ transitionDuration: `var(${dur})`, transitionTimingFunction: `var(${ease})` }}><span className={s.dot} /></span>
          <span className={s.muted}>{use}</span>
        </div>
      ))}
      <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setGo((g) => !g)}>{go ? "Play back" : "Play"}</Button>
    </div>
  );
}

function Group({ label, options, disabled, size }: { label: string; options: { id: string; text: string; n?: number }[]; disabled?: string; size?: "sm" | "md" | "lg" }) {
  const [v, setV] = useState(options[0].id);
  return (
    <ToggleGroup type="single" spacing={0} size={size} aria-label={label} value={v} onValueChange={(x) => { if (x) setV(x); }}>
      {options.map((o) => <ToggleGroupItem key={o.id} value={o.id} disabled={o.id === disabled}>{o.text}{o.n != null && <span className={s.n}>{o.n}</span>}</ToggleGroupItem>)}
    </ToggleGroup>
  );
}

export const foundationSections: CheckSection[] = [
  {
    id: "corners", title: "Corners",
    note: "PatternFly's corner scale: large for dialogs and drawers, medium for cards and floating surfaces, small for fields and icon buttons, tiny for hints, and pill for buttons and labels. An inner corner is the outer corner less the padding between them, so the two curves run parallel.",
    rows: [{ label: "Scale", items: <Corners /> }, { label: "Nesting", items: <Nested /> }],
  },
  {
    id: "type", title: "Type",
    note: "Red Hat Display for headings, Red Hat Text for everything else. Every size sits on a 4px line: 12/16, 13/18, 14/20, 16/24, 18/24, 20/28, 24/32 and 28/36. Three weights: 400 for text, 500 for buttons, labels and Display headings, 600 for titles and bold text.",
    rows: [{ label: "Scale", items: <TypeScale /> }],
  },
  {
    id: "motion", title: "Motion",
    note: "Four lengths, named by how much of the screen changes. Things leave quicker than they arrive, nothing overshoots, keyboard actions do not animate, and reduced motion keeps only the end state.",
    rows: [{ label: "Scale", items: <Motion /> }],
  },
];

export const buttonGroupSection: CheckSection = {
  id: "button-group", title: "Button group",
  note: "Pick one of a few. A soft grey track with the chosen option as a raised pill. Left and Right arrows move between options.",
  rows: [
    { label: "Default", items: <Group label="Region" options={[{ id: "eu", text: "Europe" }, { id: "us", text: "Americas" }, { id: "ap", text: "Asia Pacific" }]} /> },
    { label: "Sizes: small 28, medium 32, default 36, large 40", items: (<div className={s.stackTight}>{(["sm", "md", undefined, "lg"] as const).map((z) => <Group key={z ?? "default"} size={z} label={`Range, ${z ?? "default"}`} options={[{ id: "d", text: "24 hours" }, { id: "w", text: "7 days" }, { id: "y", text: "1 year" }]} />)}</div>) },
    { label: "With counts", items: <Group label="Severity" options={[{ id: "all", text: "All", n: 20 }, { id: "imp", text: "Important", n: 10 }, { id: "mod", text: "Moderate", n: 7 }]} /> },
    { label: "With a disabled option", items: <Group label="Range" disabled="y" options={[{ id: "d", text: "24 hours" }, { id: "w", text: "7 days" }, { id: "y", text: "1 year" }]} /> },
  ],
};
