"use client";

import { Info } from "@shared/icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@shared/ui/tooltip";
import s from "./kit.module.css";

export function InfoTip({ text, label = "More information" }: { text: string; label?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className={s.info}
          aria-label={`${label}: ${text}`}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
        >
          <Info aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>{text}</TooltipContent>
    </Tooltip>
  );
}
