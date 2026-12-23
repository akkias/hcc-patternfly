"use client";

import { createContext, use, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_ICON_SET, ICON_COOKIE, ICON_SETS, readIconSet, type IconSetId } from "./icon-sets";
import { iconPackReady, loadIconPack } from "./icon-packs";
import css from "./IconSetSwitch.module.css";

const Ctx = createContext<{ set: IconSetId; change: (id: IconSetId) => void }>({ set: DEFAULT_ICON_SET, change: () => {} });

const READY = Object.assign(Promise.resolve(), { status: "fulfilled" as const, value: undefined });

export function IconSetProvider({ initial, children }: { initial: IconSetId; children: React.ReactNode }) {

  use(iconPackReady(initial) ? READY : loadIconPack(initial));
  const [set, setSet] = useState<IconSetId>(initial);
  const change = useCallback((id: IconSetId) => {
    document.cookie = `${ICON_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
    void loadIconPack(id).then(() => setSet(id));
  }, []);

  useEffect(() => {
    const saved = readIconSet(document.cookie.split("; ").find((c) => c.startsWith(`${ICON_COOKIE}=`))?.split("=")[1]);
    if (saved !== initial) void loadIconPack(saved).then(() => setSet(saved));
  }, [initial]);
  const value = useMemo(() => ({ set, change }), [set, change]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useIconSet = () => useContext(Ctx).set;

export const useIconSetting = () => useContext(Ctx);

export function IconSetSwitch({ label = false }: { label?: boolean }) {
  const { set, change } = useContext(Ctx);
  return (
    <label className={css.wrap}>
      <span className={label ? css.label : css.hidden}>Icon library</span>
      <span className={css.field}>
        {!label && <span aria-hidden className={css.lead}>Icons</span>}
        <select className={`${css.select} ${label ? "" : css.forIcons}`} value={set} onChange={(e) => change(e.target.value as IconSetId)} title="Icon library">
          {ICON_SETS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </span>
    </label>
  );
}
