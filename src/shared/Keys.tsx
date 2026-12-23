import { Fragment } from "react";
import { Kbd } from "@shared/ui/kbd";
import { cn } from "cn";

const MODIFIERS = /^(ctrl|control|alt|option|shift|cmd|command|meta|⌘|⌥|⇧|⌃)$/i;

type Part = { key: string } | { join: string };

export function keyParts(keys: string | readonly string[]): { parts: Part[]; label: string } {
  const raw = (typeof keys === "string" ? keys.split(" ") : [...keys]).filter(Boolean).map((k) => (k.length === 1 ? k.toUpperCase() : k));
  const parts: Part[] = [];
  const seq = raw.length === 2 && raw[0] === "G" && /^[A-Z]$/.test(raw[1]);
  raw.forEach((k, i) => {
    if (i > 0) {
      const prev = raw[i - 1];
      const join = seq ? "then" : MODIFIERS.test(prev) ? "+" : "/";
      parts.push({ join });
    }
    parts.push({ key: k });
  });
  const label = parts.map((p) => ("key" in p ? p.key : p.join === "/" ? "or" : p.join === "+" ? "plus" : p.join)).join(" ");
  return { parts, label };
}

function KeysText({ keys, bare }: { keys: string | readonly string[]; bare?: boolean }) {
  const { parts } = keyParts(keys);
  const out = parts.map((p, i) => (
    <Fragment key={i}>{"key" in p ? <span>{p.key}</span> : <span aria-hidden className="font-normal opacity-60">{p.join}</span>}</Fragment>
  ));
  return bare ? <>{out}</> : <span className="inline-flex items-center gap-1">{out}</span>;
}

export function Keys({ keys, className }: { keys: string | readonly string[]; className?: string }) {
  const { label } = keyParts(keys);
  return (
    <Kbd className={cn("gap-1 px-1.5", className)} aria-label={`Shortcut: ${label}`}>
      <KeysText keys={keys} bare />
    </Kbd>
  );
}
