// The exported router asks for "__next.sermons.__PAGE__.txt" while the build may write
// "__next.sermons/__PAGE__.txt". Put the files where the browser looks for them.
import { existsSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import path from "node:path";

let moved = 0;
function flatten(root, dir) {
  for (const f of readdirSync(dir)) {
    const full = path.join(dir, f);
    if (statSync(full).isDirectory()) { flatten(root, full); continue; }
    const target = path.join(root, path.relative(root, full).split(path.sep).join("."));
    if (!existsSync(target)) { renameSync(full, target); moved++; }
  }
}
function walk(dir) {
  for (const f of readdirSync(dir)) {
    const full = path.join(dir, f);
    if (!statSync(full).isDirectory()) continue;
    if (f.startsWith("__next.")) { flatten(dir, full); rmSync(full, { recursive: true }); }
    else walk(full);
  }
}
walk("out");
console.log(`postbuild: ${moved} prefetch files flattened`);
