export const KEYS = {
  search: "Ctrl K",
  ask: "Ctrl J",
  sidebar: "[",
  dock: "]",
  filter: "/",
  shortcuts: "?",
  home: "G H",
  inbox: "G I",
  operations: "G O",
  notifications: "G N",
  services: "G S",
  preferences: "G A",
} as const;

export type ShortcutId = keyof typeof KEYS;
export type GoId = "home" | "inbox" | "operations" | "notifications" | "services" | "preferences";

const GO_IDS: GoId[] = ["home", "inbox", "operations", "notifications", "services", "preferences"];
const GO_BY_KEY: Record<string, GoId> = Object.fromEntries(GO_IDS.map((id) => [KEYS[id].split(" ")[1].toLowerCase(), id]));

export const GO_WINDOW_MS = 1000;

export const goTarget = (key: string): GoId | undefined => GO_BY_KEY[key.toLowerCase()];

export const GO_PATH: Record<Exclude<GoId, "preferences">, string> = {
  home: "", inbox: "/inbox", operations: "/operations", notifications: "/inbox?tab=activity", services: "/services",
};

export function isChord(e: KeyboardEvent, chord: string): boolean {
  const [mod, key] = chord.split(" ");
  return mod === "Ctrl" && !!key && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === key.toLowerCase();
}

export type ShortcutRow = [label: string, keys: string];
export type ShortcutGroup = [title: string, rows: ShortcutRow[]];

export type ShortcutOptions = { home?: string; sidebar?: boolean; dock?: boolean; spacePeek?: boolean;

  records?: boolean; inbox?: boolean };

export function shortcutGroups({ home = "Home", sidebar = true, dock = false, spacePeek = false, records = true, inbox = true }: ShortcutOptions = {}): ShortcutGroup[] {
  return [
    ["Anywhere", [
      ["Search or run a command", KEYS.search],
      ["Ask Red Hat", KEYS.ask],
      ["Focus the page filter, or search", KEYS.filter],
      ...(sidebar ? [["Collapse or expand the sidebar", KEYS.sidebar] as ShortcutRow] : []),
      ...(dock ? [["Show or hide the dock", KEYS.dock] as ShortcutRow] : []),
      ["Keyboard shortcuts", KEYS.shortcuts],
    ]],
    ["Go to", [
      [home, KEYS.home],
      ["Inbox", KEYS.inbox],
      ["Operations", KEYS.operations],
      ["Inbox activity", KEYS.notifications],
      ["All services", KEYS.services],
      ["Preferences", KEYS.preferences],
    ]],
    ...(records ? [["Records", [
      ...(spacePeek ? [["Peek at a focused record link", "Space"] as ShortcutRow] : []),
      ["Peek with the mouse", "Alt Click"],
      ["Close peek", "Esc"],
    ]] as ShortcutGroup] : []),
    ...(inbox ? [["Inbox", [
      ["Next / previous", "J K"],
      ["Mark done", "E"],
      ["Snooze until tomorrow", "S"],
      ["Open the record", "Enter"],
    ]] as ShortcutGroup] : []),
    ["Command palette", [
      ["Actions only", ">"],
      ["Records only", "@"],
      ["Ask a question", "?"],
      ["Peek at the result", "Alt Enter"],
    ]],
  ];
}

export const shortcutRows = (o?: ShortcutOptions): ShortcutRow[] => shortcutGroups(o).flatMap(([, rows]) => rows);
