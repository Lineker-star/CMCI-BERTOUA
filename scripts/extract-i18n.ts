// Lists every French text of the site and checks that each language has it.
// Usage: npm run i18n          → fails when a translation is missing
//        npm run i18n -- todo  → writes what is missing to i18n-todo/{lang}.json
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { TRANSLATED } from "../src/lib/types.ts";
import { seed } from "../src/lib/content.ts";
import { isText } from "../src/lib/i18n.ts";

type Name = "site" | "admin" | "content";
const keys: Record<Name, Set<string>> = { site: new Set(), admin: new Set(), content: new Set() };
for (const f of readdirSync("src", { recursive: true }).map((x) => String(x).replaceAll("\\", "/")).filter((x) => /\.tsx?$/.test(x))) {
  const to = f.startsWith("components/admin/") || f === "lib/blocks.ts" ? keys.admin : keys.site;
  for (const [, s] of readFileSync(`src/${f}`, "utf8").matchAll(/\b(?:t|m|mark|setError|setOk)\(\s*"((?:[^"\\]|\\.)+)"/g)) to.add(JSON.parse(`"${s}"`));
}
for (const k of keys.site) keys.admin.delete(k);

const SETTINGS = ["address", "site_name", "site_tagline", "footer_about", "donation_info"];
const walk = (v: unknown): void => { if (isText(v)) { if (v.fr) keys.content.add(v.fr); } else if (v && typeof v === "object") Object.values(v).forEach(walk); };
for (const [name, rows] of Object.entries(seed)) {
  const fields = TRANSLATED[name as keyof typeof TRANSLATED];
  for (const r of rows as Record<string, unknown>[]) {
    if (!fields) { walk(r); continue; }
    if (name === "site_settings" && !SETTINGS.includes(String(r.slug))) continue;
    // Centre names follow a rule (content.ts); place names stay as they are written on the spot.
    for (const f of fields) if (r[f] && !(name === "centres" && (f === "locality" || /^Centre CMCI /.test(String(r[f]))))) keys.content.add(String(r[f]));
  }
}

const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
let bad = 0;
if (process.argv[2] === "todo") mkdirSync("i18n-todo", { recursive: true });
for (const lang of ["en", "es", "ar", "zh", "ko"]) {
  const todo: Partial<Record<Name, string[]>> = {};
  for (const name of Object.keys(keys) as Name[]) {
    const file = `src/i18n/${lang}/${name}.json`, dict = (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}) as Record<string, string>;
    const missing = [...keys[name]].filter((k) => !dict[k]?.trim()), unused = Object.keys(dict).filter((k) => !keys[name].has(k));
    const broken = [...keys[name]].filter((k) => dict[k] && vars(k) !== vars(dict[k]));
    if (missing.length) todo[name] = missing;
    bad += missing.length + broken.length + unused.length;
    if (missing.length || broken.length || unused.length) console.log(`${file}: ${missing.length} missing, ${unused.length} unused, ${broken.length} with wrong {variables}`, [...broken, ...unused, ...missing].slice(0, 3));
  }
  if (process.argv[2] === "todo" && Object.keys(todo).length) writeFileSync(`i18n-todo/${lang}.json`, JSON.stringify(todo, null, 1));
}
console.log(`${keys.site.size} site, ${keys.admin.size} admin, ${keys.content.size} content texts; ${bad} problems`);
if (process.argv[2] !== "todo") process.exit(bad ? 1 : 0);
