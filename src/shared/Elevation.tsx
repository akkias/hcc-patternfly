import type { CheckSection } from "./ComponentCheck";
import css from "./Elevation.module.css";

export type ElevationUse = { flat: string; sm: string; raised?: string; md: string; lg: string; edges?: string };
export type ElevationRow = { label: string; items: React.ReactNode };

const LEVELS = [
  { key: "flat", name: "Flat", token: "none", recipe: "No shadow. A border separates it." },
  { key: "sm", name: "Small", token: "--hcc-elev-sm", recipe: "0 1px 2px at 6% + 0 1px 3px at 5%. Dark: 40% and 30%" },
  { key: "raised", name: "Raised", token: "--hcc-elev-raised", recipe: "0 1px 2px at 5% + 0 4px 12px -2px at 8%. Dark: 40% and 50%" },
  { key: "md", name: "Medium", token: "--hcc-elev-md", recipe: "A 1px hairline at 5% + 0 1px 2px at 6% + 0 8px 24px -4px at 14%. Dark: 50% and 60% plus a hairline" },
  { key: "lg", name: "Large", token: "--hcc-elev-lg", recipe: "0 1px 1px at 4% + 0 6px 24px at 10% + 0 9px 48px at 8%. Dark: 50% and 40% plus a hairline" },
] as const;

const EDGES = [
  { cls: "sm-top", token: "sm--top" }, { cls: "sm-bottom", token: "sm--bottom" },
  { cls: "md-left", token: "md--left" }, { cls: "md-right", token: "md--right" },
  { cls: "lg-top", token: "lg--top" }, { cls: "lg-bottom", token: "lg--bottom" },
  { cls: "lg-left", token: "lg--left" }, { cls: "lg-right", token: "lg--right" },
] as const;

export function elevationSection(use: ElevationUse, extra: ElevationRow[] = []): CheckSection {
  return {
    id: "elevation",
    title: "Elevation",
    note: "One scale in PatternFly colours (src/shared/pf/tokens.css): cards have a border and no shadow, and lift slightly on hover if you can click them; menus and toasts get a tight layer plus a soft one; dialogs and drawers get three soft layers. PatternFly's three levels and their edge forms point at these tokens, so every surface follows. In dark, a hairline in PatternFly's border colour draws the edge.",
    rows: [
      {
        label: "Levels",
        items: (
          <div className={css.grid}>
            {LEVELS.map((l) => (
              <div key={l.key} className={`${css.tile} ${css[l.key]}`}>
                <span className={css.name}>{l.name}</span>
                <span className={css.token}>{l.token}</span>
                <span className={css.recipe}>{l.recipe}</span>
                <span className={css.use}>{l.key === "raised" ? use.raised ?? "A card you can click, while the pointer is on it." : use[l.key]}</span>
              </div>
            ))}
          </div>
        ),
      },
      {
        label: "Edges",
        items: (
          <div className={css.grid}>
            {EDGES.map((e) => (
              <div key={e.cls} className={`${css.tile} ${css.edge} ${css[e.cls]}`}>
                <span className={css.token}>--hcc-elev-{e.token.replace("--", "-")}</span>
              </div>
            ))}
            {use.edges && <p className={`${css.use} ${css.span}`}>{use.edges}</p>}
          </div>
        ),
      },
      ...extra,
    ],
  };
}
