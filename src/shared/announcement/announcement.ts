export const ANNOUNCE_COOKIE = "hcc-pf-announce";
export const CONSOLE_ANNOUNCEMENT = {
  id: "all-services-2026-12",
  message: "All services now shows what you use and what is left to set up.",
  action: { label: "See services", path: "services" },
} as const;
export const announcementOpen = (cookie: string | undefined) => cookie !== CONSOLE_ANNOUNCEMENT.id;

const EVENT = "hcc:announcement";

export function setAnnouncement(open: boolean) {
  document.cookie = open ? `${ANNOUNCE_COOKIE}=; path=/; max-age=0; samesite=lax` : `${ANNOUNCE_COOKIE}=${CONSOLE_ANNOUNCEMENT.id}; path=/; max-age=31536000; samesite=lax`;
  if (open) delete document.documentElement.dataset.announce;
  else document.documentElement.dataset.announce = "dismissed";
  window.dispatchEvent(new CustomEvent(EVENT, { detail: open }));
}
export function onAnnouncement(fn: (open: boolean) => void) {
  const on = (e: Event) => fn((e as CustomEvent<boolean>).detail);
  window.addEventListener(EVENT, on);
  return () => window.removeEventListener(EVENT, on);
}
