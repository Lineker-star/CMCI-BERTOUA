// Browser checks on the built site. Usage: npm run build && npm run test:e2e
// PART=pages or PART=features runs one half, so that both can run at the same time.
// SHOTS=<dir> also saves a screenshot of every page.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const PORT = 4173 + (process.env.PART === "features" ? 1 : 0), BASE = `http://localhost:${PORT}`, SHOTS = process.env.SHOTS, PART = process.env.PART;
const server = spawn(process.execPath, ["node_modules/serve/build/main.js", "out", "-l", String(PORT), "-L"], { stdio: "ignore" });
const routes = readdirSync("out", { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => f.endsWith("index.html") && f !== "index.html" && !/^(404|_not-found)/.test(f)).map((f) => "/" + f.replace(/index\.html$/, ""));
setTimeout(() => { console.log("FAILED: timeout"); server.kill(); process.exit(1); }, 170_000).unref();
const failures = [], fail = (m) => failures.push(m), check = (ok, m) => { if (!ok) fail(m); };
for (let i = 0; i < 50; i++) { try { await fetch(BASE); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

// French sentences that have another wording in a language must not appear on its pages.
const french = Object.fromEntries(["en", "es", "ar", "zh", "ko"].map((l) => [l, ["site", "content"].flatMap((n) => Object.entries(JSON.parse(readFileSync(`src/i18n/${l}/${n}.json`, "utf8")))).filter(([k, v]) => k !== v && k.length > 6).map(([k]) => k)]));

const browser = await chromium.launch({ channel: "chrome" });
const context = async (o) => {
  const c = await browser.newContext({ locale: "fr-FR", reducedMotion: "reduce", ...o });
  // No network beyond this machine: the bundled content is what is being tested.
  await c.route((u) => u.hostname !== "localhost", (r) => r.abort());
  return c;
};
const links = new Set();
async function visit(ctx, name, route) {
  const p = await ctx.newPage(), errors = [], lang = route.split("/")[1];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/ERR_FAILED/.test(m.text()) && errors.push(m.text()));
  await p.goto(BASE + route, { waitUntil: "load" });
  // Lazy images outside the screen are loaded on purpose, so that a missing file is always caught.
  await p.evaluate(() => document.querySelectorAll("img").forEach((i) => { i.loading = "eager"; }));
  await p.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 8000 }).catch(() => {});
  if (SHOTS) await p.waitForTimeout(400);
  const r = await p.evaluate((sentences) => {
    const seen = new Set(document.body.innerText.split("\n").map((x) => x.trim()));
    return {
      overflow: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll("h1").length, lang: document.documentElement.lang, dir: document.documentElement.dir, title: document.title,
      broken: [...document.images].filter((i) => i.currentSrc.startsWith(location.origin) && !i.naturalWidth).map((i) => i.src),
      noAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
      links: [...document.querySelectorAll("a[href]:not(.leaflet-container a)")].map((a) => a.getAttribute("href")), french: sentences.filter((s) => seen.has(s)),
    };
  }, french[lang] ?? []);
  const at = `${name} ${route}`;
  check(!errors.length, `${at}: ${errors[0]}`); check(r.overflow <= 0, `${at}: overflows by ${r.overflow}px`); check(!r.broken.length, `${at}: broken ${r.broken}`); check(!r.noAlt, `${at}: image without alt`);
  if (lang !== "admin") { check(r.lang === lang && r.dir === (lang === "ar" ? "rtl" : "ltr"), `${at}: lang ${r.lang} ${r.dir}`); check(!r.french.length, `${at}: still in French: ${r.french.slice(0, 3).join(" | ")}`); }
  if (!/\/(admin|espace|connexion|article|page)\/$/.test(route)) { check(r.h1 === 1, `${at}: ${r.h1} h1`); check(r.title.length > 5, `${at}: title`); }
  for (const l of r.links) if (l.startsWith("/")) { links.add(l.split(/[?#]/)[0]); check(lang === "admin" || /^\/(fr|en|es|ar|zh|ko|admin|images)\//.test(l), `${at}: link without language ${l}`); }
  check(!r.links.includes("#"), `${at}: dead "#" link`);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${name}${route.replaceAll("/", "_")}.jpg`), type: "jpeg", quality: 60, fullPage: true });
  await p.close();
}
async function pool(jobs) { await Promise.all(Array.from({ length: 8 }, async () => { while (jobs.length) { const j = jobs.shift(); await visit(...j).catch((e) => fail(`${j[1]} ${j[2]}: ${e.message}`)); } })); }

async function features(ctx) {
  const p = await ctx.newPage(), count = (s) => p.locator(s).count(), go = (r) => p.goto(BASE + r, { waitUntil: "load" });
  await go("/fr/centres/");
  await p.waitForSelector(".pin"); check((await count(".pin")) === 49, "centres: 49 markers");
  await p.getByRole("searchbox").fill("koume"); await p.waitForTimeout(150);
  check((await count("main li.tile")) === 2 && (await count(".pin")) === 2, `centres: search "koume" gives ${await count(".pin")}`);
  await p.getByRole("searchbox").fill(""); await p.getByRole("button", { name: "Centre missionnaire", exact: true }).click(); await p.waitForTimeout(150);
  check((await count(".pin")) === 13, `centres: mission filter gives ${await count(".pin")}`);
  await p.locator("main li.tile button").first().click(); check((await count(".leaflet-popup")) === 1, "centres: popup");
  await p.getByRole("button", { name: "Le plus proche de moi" }).click(); await p.getByText("Centres classés").waitFor({ timeout: 4000 }).catch(() => fail("centres: geolocation"));
  await go("/fr/sermons/");
  await p.getByRole("searchbox").fill("andoseh"); check((await count("main article")) === 2, "sermons: search");
  await p.getByRole("searchbox").fill("zzz"); check(await p.getByText("Aucun message ne correspond").isVisible(), "sermons: empty state");
  await go("/fr/medias/");
  await p.locator("main li button").first().click(); await p.keyboard.press("ArrowRight");
  check(await p.getByText("(2 / 56)").isVisible(), "gallery: keyboard"); await p.keyboard.press("Escape"); check((await count("dialog[open]")) === 0, "gallery: escape");
  await p.getByRole("button", { name: /Voir plus/ }).click(); check((await count("main li button")) === 36, "gallery: load more");
  await go("/fr/recherche/?q=priere"); await p.waitForTimeout(150); check((await count("main li a")) > 5, "search: results");
  await go("/en/recherche/?q=prayer"); await p.waitForTimeout(150); check((await count("main li a")) > 5, "search: results in English");
  await go("/fr/blog/"); await p.getByRole("button", { name: "Missions", exact: true }).click(); check((await count("main li")) === 1, "blog: filter");
  await go("/fr/programmes/");
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: /Ajouter/ }).first().click()]); check(dl.suggestedFilename().endsWith(".ics"), "calendar file");
  await go("/en/nous-rejoindre/?souhait=centre"); await p.waitForTimeout(150); check((await p.locator("[name=interest]").inputValue()) === "Ouvrir un centre dans ma localité", "join: preset, stored in French");
  await go("/fr/blog/article/?slug=la-priere-qui-transforme-les-nations"); await p.getByRole("heading", { level: 1 }).waitFor({ timeout: 4000 }).catch(() => fail("live article"));
  await p.close();
}
// Its own browser storage: the other checks also record the language they visit.
async function languages() {
  const ctx = await context({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), go = (r) => p.goto(BASE + r, { waitUntil: "load" });
  await go("/fr/priere/"); await p.locator("header > div summary").click(); await p.locator('header a[hreflang="ar"]').first().click(); await p.waitForURL("**/ar/priere/");
  check((await p.evaluate(() => document.documentElement.dir)) === "rtl", "switch to Arabic");
  await p.waitForTimeout(300); await go("/"); await p.waitForURL("**/ar/"); await go("/ar/nimporte-quoi-encore/x/"); check((await p.evaluate(() => document.documentElement.dir)) === "rtl", "404 speaks Arabic");
  await ctx.close();
  const korean = await context({ locale: "ko-KR" }), k = await korean.newPage(); await k.goto(BASE); await k.waitForURL("**/ko/", { timeout: 5000 }).catch(() => fail("browser language")); await korean.close();
}
async function motion() {
  const ctx = await context({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" }), p = await ctx.newPage();
  await p.goto(BASE + "/fr/", { waitUntil: "load" });
  const slide = () => p.locator('main [aria-roledescription="carousel"] [aria-current="true"]').first().getAttribute("aria-label");
  const first = await slide(); await p.waitForTimeout(8500); check((await slide()) !== first, "slider moves on its own");
  await p.getByRole("button", { name: "Mettre le diaporama en pause" }).click(); const held = await slide(); await p.waitForTimeout(7600); check((await slide()) === held, "slider can be paused");
  // Everything must end up visible once the page has been read.
  for (let y = 0; y < 12; y++) { await p.mouse.wheel(0, 850); await p.waitForTimeout(250); }
  await p.waitForTimeout(1500);
  const hidden = await p.evaluate(() => [...document.querySelectorAll("[data-reveal]")].filter((e) => { const r = e.getBoundingClientRect(); return r.left < innerWidth - 150 && r.right > 0 && r.bottom < innerHeight && !e.classList.contains("in"); }).length);
  check(!hidden, `${hidden} blocks never revealed`);
  await ctx.close();
}
async function mobileMenu(ctx) {
  const p = await ctx.newPage(); await p.goto(BASE + "/fr/");
  await p.getByRole("button", { name: "Ouvrir le menu" }).click();
  await p.locator("dialog summary", { hasText: "Notre église" }).click(); await p.locator("dialog a", { hasText: "Nos centres" }).click();
  await p.waitForURL("**/fr/centres/"); await p.waitForTimeout(300); check((await p.locator("dialog[open]").count()) === 0, "mobile menu closes"); check(await p.locator(".tabbar [aria-current=page]", { hasText: "Centres" }).isVisible(), "quick access bar"); await p.setViewportSize({ width: 844, height: 390 }); check(!(await p.locator(".tabbar").isVisible()), "no quick access bar sideways"); await p.close();
}

let visits = 0;
try {
  const desk = await context({ viewport: { width: 1440, height: 900 }, permissions: ["geolocation"], geolocation: { latitude: 4.43, longitude: 14.36 } });
  const phone = await context({ viewport: { width: 375, height: 780 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  // French and Arabic (right to left) on both screens, the others once: they share the same layout.
  const jobs = routes.flatMap((r) => [[phone, "mobile", r], ...(/^\/(en|es|zh|ko)\//.test(r) ? [] : [[desk, "desktop", r]])]);
  visits = PART === "features" ? 0 : jobs.length;
  await Promise.all([...(PART === "features" ? [] : [pool(jobs)]), ...(PART === "pages" ? [] : [features(desk), languages(), mobileMenu(phone), motion()])]);
  for (const l of links) check(existsSync(path.join("out", l, "index.html")) || (/\.\w+$/.test(l) && existsSync(path.join("out", l))), `dead link: ${l}`);
} catch (e) { fail(e.message); } finally { await browser.close(); server.kill(); }
console.log(failures.length ? `FAILED (${failures.length})\n` + failures.slice(0, 40).join("\n") : `PASSED (${PART ?? "all"}): ${routes.length} pages, ${visits} visits, ${links.size} internal links`);
process.exit(failures.length ? 1 : 0);
