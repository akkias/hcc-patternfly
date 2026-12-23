"use client";

import { useState } from "react";
import { EmptyIcon } from "@shared/EmptyIcon";
import { Box, CircleCheck, Globe, PageSearch, Search } from "@shared/icons";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@shared/ui/empty";
import s from "./empty-state.module.css";

export type EmptyKind = "no-results" | "offline" | "caught-up" | "not-found" | "first-use";

const KINDS: Record<EmptyKind, { icon: typeof Search; title: string; body: string }> = {
  "no-results": { icon: Search, title: "No results match", body: "Nothing matches these filters. Try removing one." },
  offline: { icon: Globe, title: "You are offline", body: "This loads again when your connection is back." },
  "caught-up": { icon: CircleCheck, title: "You are caught up", body: "Nothing needs your attention right now." },
  "not-found": { icon: PageSearch, title: "Not found", body: "This page was moved or removed, or the link is wrong." },
  "first-use": { icon: Box, title: "Nothing here yet", body: "Add your first item to get started." },
};

type Copy = { kind?: EmptyKind; title: string; body: string };

export function EmptyState({ kind, title, body, action }: {
  kind?: EmptyKind;

  title?: string;

  body?: string;

  action?: React.ReactNode;
}) {
  const now: Copy = { kind, title: title ?? (kind ? KINDS[kind].title : ""), body: body ?? (kind ? KINDS[kind].body : "") };
  const key = `${kind}|${now.title}`;
  const [last, setLast] = useState({ key, copy: now });
  const [old, setOld] = useState<{ key: string; copy: Copy } | null>(null);
  if (last.key !== key) { setOld(last); setLast({ key, copy: now }); }

  return (
    <Empty className={s.root} role="status">
      {old && <div key={`old-${old.key}`} className={s.old} aria-hidden onAnimationEnd={() => setOld(null)}><Words copy={old.copy} /></div>}
      <div key={key} className={s.now} data-swap={old ? true : undefined}>
        <Words copy={now} />
        {action && <EmptyContent className={s.actions}>{action}</EmptyContent>}
      </div>
    </Empty>
  );
}

function Words({ copy }: { copy: Copy }) {
  const Icon = copy.kind && KINDS[copy.kind].icon;
  return (
    <EmptyHeader>
      <EmptyMedia>{Icon ? <Icon aria-hidden /> : <EmptyIcon title={copy.title} />}</EmptyMedia>
      <EmptyTitle>{copy.title}</EmptyTitle>
      <EmptyDescription>{copy.body}</EmptyDescription>
    </EmptyHeader>
  );
}
