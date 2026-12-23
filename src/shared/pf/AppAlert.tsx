"use client";

import type { ReactNode } from "react";
import { Alert as PfAlert, AlertActionCloseButton, AlertActionLink as PfAlertActionLink } from "@patternfly/react-core";
import { cn } from "@shared/utils";

export type AlertVariant = "info" | "success" | "warning" | "danger" | "custom";
export type AlertLook = "ring" | "bar";

const WORD: Record<AlertVariant, string> = { info: "Info", success: "Success", warning: "Warning", danger: "Danger", custom: "Custom" };

export interface AlertProps {
  variant?: AlertVariant;
  look?: AlertLook;

  title: ReactNode;

  children?: ReactNode;

  actions?: ReactNode;

  onClose?: () => void;
  appearance?: "inline" | "toast" | "plain";

  live?: "polite" | "assertive";

  severityWord?: string;
  id?: string;
  className?: string;
}

export function Alert({ variant = "info", look = "ring", title, children, actions, onClose, appearance = "inline", live, severityWord, id, className }: AlertProps) {
  const word = severityWord ?? WORD[variant];
  const bar = appearance === "inline" && look === "bar";

  const heading = bar && (children || actions) ? (
    <>{title}{children && <span className="pfk-alert-bar-text"> {children}</span>}{actions && <span className="pfk-alert-bar-actions">{actions}</span>}</>
  ) : title;
  return (
    <PfAlert
      id={id}
      data-slot="pf-alert"
      data-alert={bar ? "bar" : appearance}
      data-alert-tone={variant}
      variant={variant}
      variantLabel={`${word} alert:`}
      title={heading}
      isInline={appearance !== "toast"}
      isPlain={appearance === "plain"}
      isLiveRegion={!!live}
      aria-live={live}
      actionClose={onClose && <AlertActionCloseButton onClose={onClose} aria-label={`Dismiss ${word.toLowerCase()} alert`} />}
      actionLinks={bar ? undefined : actions}
      className={cn("pfk-alert", bar && "pfk-alert-bar", className)}
    >
      {bar ? undefined : children}
    </PfAlert>
  );
}

export function AlertActionLink({ children, onClick, href }: { children: ReactNode; onClick?: () => void; href?: string }) {
  return href ? (
    <PfAlertActionLink component="a" href={href}>{children}</PfAlertActionLink>
  ) : (
    <PfAlertActionLink onClick={onClick}>{children}</PfAlertActionLink>
  );
}
