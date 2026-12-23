"use client";

import { cloneElement, type MouseEvent as ReactMouseEvent, type ReactElement, type ReactNode } from "react";
import { Tooltip } from "@patternfly/react-core";
import { Keys, keysOf } from "./ConsoleChrome";

export function HeaderTip({ content, keys, children }: { content: ReactNode; keys?: string; children: ReactElement }) {
  const body = keys ? <span className="hcc-tip-row">{content}<Keys keys={keysOf(keys)} /></span> : content;

  const child = children as ReactElement<{ onClickCapture?: (e: ReactMouseEvent<HTMLElement>) => void }>;
  const trigger = cloneElement(child, {
    onClickCapture: (e: ReactMouseEvent<HTMLElement>) => { child.props.onClickCapture?.(e); e.currentTarget.dispatchEvent(new MouseEvent("mouseleave")); },
  });
  return (
    <Tooltip content={body} aria="none" position="bottom" entryDelay={300} appendTo={() => document.body}>
      {trigger}
    </Tooltip>
  );
}
