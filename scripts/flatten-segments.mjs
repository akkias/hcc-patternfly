// After a static export, Next writes route segment payloads as nested folders
// (__next.$d$ws/$oc$slug/__PAGE__.txt) while the client requests them as one dotted
// file name (__next.$d$ws.$oc$slug.__PAGE__.txt). Static hosts can't map one to the
// other, so this copies every nested payload to its dotted name.
import fs from "node:fs";
import path from "node:path";

const out = path.resolve(process.argv[2] ?? "out");
let copied = 0;

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (!e.isDirectory()) continue;
    if (e.name.startsWith("__next.")) flatten(p, dir, e.name);
    else walk(p);
  }
}

function flatten(dir, parent, prefix) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    const name = `${prefix}.${e.name}`;
    if (e.isDirectory()) flatten(p, parent, name);
    else { fs.copyFileSync(p, path.join(parent, name)); copied++; }
  }
}

walk(out);
console.log(`Flattened ${copied} segment payloads in ${out}`);
