export const ICON_SETS = [
  { id: "iconoir", name: "Iconoir" },
  { id: "patternfly", name: "PatternFly" },
  { id: "lucide", name: "Lucide" },
  { id: "tabler", name: "Tabler" },
  { id: "phosphor", name: "Phosphor" },
  { id: "hugeicons", name: "Hugeicons animated" },
  { id: "central", name: "Central" },
  { id: "keyline", name: "Keyline" },
  { id: "vadivam", name: "Vadivam" },
  { id: "coolicons", name: "coolicons" },
] as const;

export type IconSetId = (typeof ICON_SETS)[number]["id"];
export const ICON_COOKIE = "hcc-pf-icons";

export const DEFAULT_ICON_SET: IconSetId = "iconoir";
export const isIconSet = (v: unknown): v is IconSetId => ICON_SETS.some((s) => s.id === v);
export const readIconSet = (v: string | undefined): IconSetId => (isIconSet(v) ? v : DEFAULT_ICON_SET);
