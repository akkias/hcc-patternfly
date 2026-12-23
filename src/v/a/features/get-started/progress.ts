"use client";

import { useGuideState } from "@a/data/stores";
import { detected, type Guide } from "@a/data/seed/get-started";

export function useGuideProgress(ws: string, g: Guide) {
  const state = useGuideState();
  const marked = state.done[ws] ?? [];
  const steps = g.steps.map((s) => {
    const proof = detected(ws, s);
    return { step: s, proof, done: !!proof || marked.includes(`${g.id}:${s.id}`) };
  });
  const done = steps.filter((s) => s.done).length;
  return { steps, done, total: steps.length, next: steps.find((s) => !s.done)?.step.id, hidden: !!state.hidden[ws] };
}
