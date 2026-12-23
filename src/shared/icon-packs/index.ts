import type { IconSetId } from "../icon-sets";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type IconPack = { icons: Record<string, any>; animated?: Record<string, any> };

const LOADERS: Partial<Record<IconSetId, () => Promise<{ pack: IconPack }>>> = {
  patternfly: () => import("./patternfly"),
  tabler: () => import("./tabler"),
  phosphor: () => import("./phosphor"),
  hugeicons: () => import("./hugeicons"),
  iconoir: () => import("./iconoir"),
  keyline: () => import("./keyline"),
  central: () => import("./central"),
  vadivam: () => import("./vadivam"),
  coolicons: () => import("./coolicons"),
};
const loaded: Partial<Record<IconSetId, IconPack>> = {};
const loading: Partial<Record<IconSetId, Promise<void>>> = {};
const failed = new Set<IconSetId>();

export const iconPack = (id: IconSetId) => loaded[id];

export function loadIconPack(id: IconSetId): Promise<void> {
  const load = LOADERS[id];
  if (!load) return (loading[id] ??= Promise.resolve());
  return (loading[id] ??= load().then((m) => { loaded[id] = m.pack; }, () => { failed.add(id); delete loading[id]; }));
}
export const iconPackReady = (id: IconSetId) => !LOADERS[id] || !!loaded[id] || failed.has(id);
