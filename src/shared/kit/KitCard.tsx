"use client";

import type React from "react";
import { Badge, Card as PfCard, CardBody, CardFooter, CardHeader, CardTitle } from "@patternfly/react-core";
const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(" ");
import s from "./kit.module.css";

const fmt = (n: number) => n.toLocaleString("en-US");

export function Card({ title, count, note, subtitle, action, footer, children, flush, className, bodyClassName, id, level = 2, ...rest }: {
  title: React.ReactNode; count?: number; subtitle?: React.ReactNode; action?: React.ReactNode; footer?: React.ReactNode;

  note?: React.ReactNode;
  children?: React.ReactNode; flush?: boolean; className?: string; bodyClassName?: string; id?: string; level?: 1 | 2 | 3;
} & Omit<React.HTMLAttributes<HTMLElement>, "title" | "children" | "className" | "id">) {
  const H = `h${level}` as "h1" | "h2" | "h3";
  const hasBody = children !== undefined && children !== null && children !== false;
  return (
    <PfCard component="section" aria-labelledby={id} data-kit-card {...(rest as object)} className={cx("pfc-card", className)}>
      <CardHeader className="pfc-card-head" actions={action ? { actions: action, hasNoOffset: true, className: "pfc-card-actions" } : undefined}>
        <CardTitle className="pfc-card-title-row">
          <H id={id} tabIndex={level === 1 ? -1 : undefined} data-panel-title={level === 1 ? "" : undefined} className="pf-v6-c-card__title-text pfc-card-title">
            <span className={s.titleText}>{title}</span>
            {count !== undefined && <Badge isRead className="pfk-count">{fmt(count)}</Badge>}
          </H>
          {note}
        </CardTitle>
        {subtitle && <p className="pfc-card-sub">{subtitle}</p>}
      </CardHeader>
      {hasBody && <CardBody className={cx("pfc-card-body", flush && "pfc-flush", bodyClassName)}>{children}</CardBody>}
      {footer && <CardFooter className="pfc-card-foot">{footer}</CardFooter>}
    </PfCard>
  );
}
