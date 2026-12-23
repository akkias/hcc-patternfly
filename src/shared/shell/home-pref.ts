"use client";

import { useSyncExternalStore } from "react";
import { createStore } from "@a/data/stores";

export const HOMES = [
  { id: "dashboard", name: "Dashboard", line: "Widgets you arrange; opens on Catch-up" },
  { id: "briefing", name: "Briefing", line: "Decisions, suggestions, estate, change calendar" },
  { id: "foryou", name: "For You", line: "A personal feed of what needs you" },
] as const;
export type HomeId = (typeof HOMES)[number]["id"];
export const DEFAULT_HOME: HomeId = "dashboard";

const store = createStore<{ home: HomeId }>("hcc.pf.home.v1", { home: DEFAULT_HOME }, () => (typeof window === "undefined" ? undefined : window.localStorage));
export const useHomePref = () => useSyncExternalStore(store.subscribe, store.get, store.getServer).home;
export const setHomePref = (home: HomeId) => store.set(() => ({ home }));
