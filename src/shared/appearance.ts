import { ANNOUNCE_COOKIE, CONSOLE_ANNOUNCEMENT } from "./announcement/announcement";

export const THEMES = [
  { id: "light", name: "Light" },
  { id: "dark", name: "Dark" },
  { id: "system", name: "System" },
] as const;
export const GLASS_TINTS = [
  { id: "off", name: "Off" },
  { id: "sky", name: "Sky" },
  { id: "sand", name: "Sand" },

  { id: "patternfly", name: "PatternFly" },
] as const;
export const MATERIALS = [
  { id: "solid", name: "Solid" },
  { id: "frosted", name: "Frosted" },
  { id: "colour", name: "Frosted with color" },
] as const;
export const BACKDROPS = [
  { id: "wash", name: "Wash" },
  { id: "aurora", name: "Aurora" },
  { id: "dawn", name: "Dawn" },
  { id: "fluted", name: "Fluted" },
  { id: "contours", name: "Contours" },
  { id: "dots", name: "Dots" },
] as const;

export const SHELLS = [
  { id: "sidebar", name: "Sidebar", line: "Everything in one sidebar: workspace on top, platforms and pinned pages, profile at the foot." },
  { id: "masthead", name: "Masthead", line: "No sidebar: platforms in the masthead, the chosen platform's pages as pills under it." },

  { id: "pf", name: "PatternFly default", line: "PatternFly's default page: masthead across the top, the sidebar under it, the breadcrumb and title stuck to the top of the page." },
] as const;
export const PREVIEW_COOKIE = "hcc-pf-preview";

export const WEIGHTS = ["300", "350", "400", "450", "500", "550", "600"].map((w) => ({ id: w, name: w })) as readonly { id: "300" | "350" | "400" | "450" | "500" | "550" | "600"; name: string }[];
export const DENSITIES = [
  { id: "comfortable", name: "Comfortable" },
  { id: "compact", name: "Compact" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export type GlassTint = (typeof GLASS_TINTS)[number]["id"];
export type MaterialId = (typeof MATERIALS)[number]["id"];
export type BackdropId = (typeof BACKDROPS)[number]["id"];
export type DensityId = (typeof DENSITIES)[number]["id"];
export type ShellId = (typeof SHELLS)[number]["id"];
export type WeightId = (typeof WEIGHTS)[number]["id"];

export const APPEARANCE = {
  shell: { cookie: "hcc-pf-shell", fallback: "sidebar", options: SHELLS },
  theme: { cookie: "hcc-pf-mode", fallback: "system", options: THEMES },
  glass: { cookie: "hcc-pf-glass", fallback: "off", options: GLASS_TINTS },
  material: { cookie: "hcc-pf-material", fallback: "solid", options: MATERIALS },
  backdrop: { cookie: "hcc-pf-backdrop", fallback: "wash", options: BACKDROPS },
  density: { cookie: "hcc-pf-density", fallback: "comfortable", options: DENSITIES },
  weight: { cookie: "hcc-pf-weight", fallback: "400", options: WEIGHTS },
} as const;

export type AppearanceKey = keyof typeof APPEARANCE;
export type AppearanceState = { shell: ShellId; theme: ThemeId; glass: GlassTint; material: MaterialId; backdrop: BackdropId; density: DensityId; weight: WeightId };

const readCookie = (name: string) => document.cookie.split("; ").find((c) => c.startsWith(`${name}=`))?.split("=")[1];

export function readAppearance(previewed = true): AppearanceState {
  const out = {} as Record<AppearanceKey, string>;
  for (const key of Object.keys(APPEARANCE) as AppearanceKey[]) {
    const { cookie, fallback, options } = APPEARANCE[key];
    const v = readCookie(cookie);
    out[key] = options.some((o) => o.id === v) ? (v as string) : fallback;
  }
  const p = previewed ? previewShell() : undefined;
  if (p) out.shell = p;
  return out as AppearanceState;
}

export function previewShell(): ShellId | undefined {
  const v = readCookie(PREVIEW_COOKIE);
  return SHELLS.some((o) => o.id === v) ? (v as ShellId) : undefined;
}

const YEAR = 31536000;
const save = (name: string, value: string) => { document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`; };
const clearPreview = () => { document.cookie = `${PREVIEW_COOKIE}=; path=/; max-age=0; samesite=lax`; };

function animate(change: () => void) {
  const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (d.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) d.startViewTransition(change);
  else change();
}

export function setAppearance<K extends AppearanceKey>(key: K, value: AppearanceState[K]) {
  save(APPEARANCE[key].cookie, value);
  if (key === "shell") { clearPreview(); animate(() => applyAppearance(readAppearance())); return; }
  applyAppearance(readAppearance());
}

export function keepPreview() {
  const p = previewShell();
  if (p) save(APPEARANCE.shell.cookie, p);
  clearPreview();
  animate(() => applyAppearance(readAppearance()));
}

export function endPreview() {
  clearPreview();
  animate(() => applyAppearance(readAppearance()));
}

export function applyAppearance(s: AppearanceState) {
  const html = document.documentElement;
  const dark = s.theme === "dark" || (s.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  html.classList.toggle("dark", dark);
  html.classList.toggle("pf-v6-theme-dark", dark);
  const attr = (name: string, value: string | undefined) => (value ? html.setAttribute(name, value) : html.removeAttribute(name));
  attr("data-shell", s.shell);
  attr("data-glass", s.glass === "off" || s.glass === "patternfly" ? undefined : s.glass);
  html.classList.toggle("pf-v6-theme-glass", s.glass === "patternfly");
  attr("data-material", s.material === "solid" ? undefined : s.material);
  attr("data-backdrop", s.material === "colour" && s.backdrop !== "wash" ? s.backdrop : undefined);
  attr("data-density", s.density === "compact" ? "compact" : undefined);
  attr("data-weight", s.weight === "400" ? undefined : s.weight);
  window.dispatchEvent(new Event("hcc-appearance"));
}

export const APPEARANCE_SCRIPT = `(function(){var A=${JSON.stringify(
  Object.fromEntries(Object.entries(APPEARANCE).map(([k, v]) => [k, { c: v.cookie, f: v.fallback, o: v.options.map((o) => o.id) }])),
)};var m=window.matchMedia("(prefers-color-scheme: dark)");function g(n){var r=document.cookie.split("; ").find(function(c){return c.indexOf(n+"=")===0});return r?r.split("=")[1]:undefined}var P="${PREVIEW_COOKIE}";try{var u=new URL(location.href),l=u.searchParams.get("layout");if(l&&A.shell.o.indexOf(l)>=0){document.cookie=P+"="+l+"; path=/; samesite=lax";u.searchParams.delete("layout");history.replaceState(history.state,"",u.pathname+u.search+u.hash)}}catch(e){}function s(){var h=document.documentElement,v={};for(var k in A){var x=g(A[k].c);v[k]=A[k].o.indexOf(x)>=0?x:A[k].f}var p=g(P);if(A.shell.o.indexOf(p)>=0)v.shell=p;h.setAttribute("data-shell",v.shell);var d=v.theme==="dark"||(v.theme==="system"&&m.matches);h.classList.toggle("dark",d);h.classList.toggle("pf-v6-theme-dark",d);function a(n,x){x?h.setAttribute(n,x):h.removeAttribute(n)}a("data-glass",v.glass==="off"||v.glass==="patternfly"?0:v.glass);h.classList.toggle("pf-v6-theme-glass",v.glass==="patternfly");a("data-material",v.material==="solid"?0:v.material);a("data-backdrop",v.material==="colour"&&v.backdrop!=="wash"?v.backdrop:0);a("data-density",v.density==="compact"?"compact":0);a("data-weight",v.weight==="400"?0:v.weight)}s();try{var n=g("${ANNOUNCE_COOKIE}");if(n==="${CONSOLE_ANNOUNCEMENT.id}")document.documentElement.setAttribute("data-announce","dismissed")}catch(e){}m.addEventListener("change",s)})()`;
