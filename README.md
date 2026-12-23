# Hybrid Cloud Console on PatternFly

A redesigned Red Hat Hybrid Cloud Console, built with PatternFly 6 components and tokens. It runs on sample data only: there is no backend and no sign-in.

## Run it

Requires Node.js 22 or later.

```sh
npm install
npm run dev
```

Then open http://localhost:3000.

For a production build:

```sh
npm run build
npm start
```

### Central icons

One of the optional icon sets, `@central-icons-react`, is a licensed package whose install step checks for a key. Copy `.env.example` to `.env.local`, add your key, and export it before `npm install`, or remove the package and its icon set if you don't have one.

## Stack

Next.js 16 (App Router), React 19, PatternFly 6, Tailwind CSS 4, iconoir icons, motion and cmdk.

## Layout

- `src/app`: routes. `/[ws]/[[...slug]]` renders every page of a workspace.
- `src/shared/shell`: the console shell (sidebar, masthead, PatternFly page layouts, Ask panel, notifications, settings).
- `src/shared/pf`: PatternFly overrides, layout styles and the project's own tokens.
- `src/v/a`: pages, features and the sample data (`data/seed`, with worst-case data in `data/fixtures` for development only).

## GitHub Pages

`npm run build:pages` builds a static copy of the site into `out/`, served under `/hcc-patternfly`. Pass another base path to the script (`node scripts/build-pages.mjs /my-path`) for a different repository name. Publish `out/` to the `gh-pages` branch.

Workspace and service pages are prerendered. Record pages (a single cluster, system or CVE) load through `404.html`, which renders the requested page in the browser.
