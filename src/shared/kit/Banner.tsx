"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button, Card as PfCard } from "@patternfly/react-core";
import { X } from "@shared/icons";
import s from "./banner.module.css";

import type { BannerHue, BannerShape } from "./banner-util";
export type { BannerHue, BannerShape } from "./banner-util";

export function BannerArt({ hue = "blue", shape = 0, size = "md", className, children }: {
  hue?: BannerHue; shape?: BannerShape; size?: "sm" | "md" | "lg" | "fill"; className?: string; children?: ReactNode;
}) {
  return (
    <div className={[s.hue, s.art, className].filter(Boolean).join(" ")} data-hue={hue} data-shape={shape} data-size={size}>
      {children}
    </div>
  );
}

export function AppTile({ size = "md", label, children }: { size?: "sm" | "md" | "lg"; label?: string; children: ReactNode }) {
  return (
    <span className={s.tile} data-size={size} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {children}
    </span>
  );
}

export function ConnectPair({ from, to, state = "idle", size = "lg" }: { from: ReactNode; to: ReactNode; state?: "idle" | "busy" | "done"; size?: "md" | "lg" }) {
  return (
    <>
      <AppTile size={size}>{from}</AppTile>
      <span className={s.link} aria-hidden data-busy={state === "busy" || undefined} data-done={state === "done" || undefined}>
        <span /><span /><span />
      </span>
      <AppTile size={size}>{to}</AppTile>
    </>
  );
}

export function BannerWindow({ children }: { children: ReactNode }) {
  return (
    <div className={s.window}>
      <div className={s.windowBar} aria-hidden><span /><span /><span /></div>
      {children}
    </div>
  );
}

export function BannerCard({ hue = "blue", shape = 0, layout = "stack", art, eyebrow, title, text, extra, corner, meta, actions, href, onNavigate, headingLevel = 3, artSize, wide, className }: {
  hue?: BannerHue;
  shape?: BannerShape;
  layout?: "stack" | "feature" | "row" | "compact";

  art?: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;

  text?: ReactNode;

  extra?: ReactNode;

  corner?: ReactNode;
  meta?: ReactNode;

  actions?: ReactNode;
  href?: string;
  onNavigate?: () => void;
  headingLevel?: 2 | 3 | 4;
  artSize?: "sm" | "md" | "lg";

  wide?: boolean;
  className?: string;
}) {
  const H = `h${headingLevel}` as "h2";
  const size = artSize ?? (layout === "row" || layout === "compact" ? "fill" : layout === "feature" ? "lg" : "md");
  return (
    <PfCard className={["pfk-banner-card", s.hue, s.card, className].filter(Boolean).join(" ")} data-hue={hue} data-layout={layout} data-wide={wide || undefined} data-link={href ? true : undefined} data-corner={corner ? true : undefined}>
      <BannerArt hue={hue} shape={shape} size={size}>{art}</BannerArt>
      <div className={s.body}>
        <div className={s.copy}>
          {eyebrow && <span className={s.eyebrow}>{eyebrow}</span>}
          <H className={s.title}>{href ? <Link href={href} onClick={onNavigate}>{title}</Link> : title}</H>
          {text && <p className={s.text}>{text}</p>}
        </div>
        {corner && <span className={s.corner}>{corner}</span>}
        {extra && <div className={s.extra}>{extra}</div>}
        {(meta || actions) && (
          <div className={s.foot}>
            {meta && <span className={s.meta}>{meta}</span>}
            {actions && <span className={s.actions}>{actions}</span>}
          </div>
        )}
      </div>
    </PfCard>
  );
}

export function BannerDialogArt({ hue = "blue", shape = 0, onClose, children }: { hue?: BannerHue; shape?: BannerShape; onClose?: () => void; children?: ReactNode }) {
  return (
    <div className="relative">
      <BannerArt hue={hue} shape={shape} size="lg" className={s.dialogArt}>{children}</BannerArt>
      {onClose && (
        <Button variant="plain" className={`pfk-btn pfk-icon pfk-on-wash ${s.close}`} onClick={onClose} aria-label="Close" icon={<X aria-hidden />} />
      )}
    </div>
  );
}

export function BannerDialogBody({ children }: { children: ReactNode }) {
  return <div className={s.dialogBody}>{children}</div>;
}

export function BannerDialogHead({ align = "center", children }: { align?: "center" | "start"; children: ReactNode }) {
  return <div className={s.dialogHead} data-align={align}>{children}</div>;
}

export { s as bannerStyles };
