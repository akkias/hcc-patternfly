// Builds the static site for GitHub Pages into out/.
//   node scripts/build-pages.mjs [base-path]   (default: /hcc-patternfly)
import { execSync } from "node:child_process";
import fs from "node:fs";

const basePath = process.argv[2] ?? "/hcc-patternfly";
execSync("npx next build", { stdio: "inherit", env: { ...process.env, STATIC_EXPORT: "1", NEXT_PUBLIC_BASE_PATH: basePath } });
execSync("node scripts/flatten-segments.mjs out", { stdio: "inherit" });
fs.writeFileSync("out/.nojekyll", "");
