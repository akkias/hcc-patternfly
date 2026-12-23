export const FIXTURE_NOW = Date.parse("2026-12-04T09:30:00Z");

export const ago = (min: number) => new Date(FIXTURE_NOW - min * 60_000).toISOString();

export function consoleNow() {
  if (typeof window === "undefined") return FIXTURE_NOW;
  let start = Number(window.sessionStorage.getItem("hcc.session-start"));
  if (!start) {
    start = Date.now();
    window.sessionStorage.setItem("hcc.session-start", String(start));
  }
  return FIXTURE_NOW + (Date.now() - start);
}
