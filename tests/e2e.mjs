// Browser checks on the built site. Usage: npm run build && npm run test:e2e
// SHOTS=<dir> also saves a screenshot of every page.
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const PORT = 4173, BASE = `http://localhost:${PORT}`, SHOTS = process.env.SHOTS;
const server = spawn(process.execPath, ["node_modules/serve/build/main.js", "out", "-l", String(PORT), "-L"], { stdio: "ignore" });
const routes = readdirSync("out", { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => f.endsWith("index.html") && !/^(404|_not-found)/.test(f)).map((f) => "/" + f.replace(/index\.html$/, ""));
setTimeout(() => { console.log("FAILED: timeout"); server.kill(); process.exit(1); }, 100_000).unref();
const failures = [], fail = (m) => failures.push(m);
const check = (ok, m) => { if (!ok) fail(m); };
for (let i = 0; i < 50; i++) { try { await fetch(BASE); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

const browser = await chromium.launch({ channel: "chrome" });
const context = async (o) => {
  const c = await browser.newContext({ locale: "fr-FR", ...o });
  // No network beyond this machine: map tiles and embeds are not what is being tested.
  await c.route((u) => u.hostname !== "localhost", (r) => r.abort());
  return c;
};
const links = new Set();
async function visit(ctx, name, route) {
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/ERR_FAILED/.test(m.text()) && errors.push(m.text()));
  await p.goto(BASE + route, { waitUntil: "load" });
  // Lazy images outside the screen are loaded on purpose, so that a missing file is always caught.
  await p.evaluate(() => document.querySelectorAll("img").forEach((i) => { i.loading = "eager"; }));
  await p.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 8000 }).catch(() => {});
  if (SHOTS) await p.waitForTimeout(400);
  const r = await p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll("h1").length,
    broken: [...document.images].filter((i) => i.currentSrc.startsWith(location.origin) && !i.naturalWidth).map((i) => i.src),
    pending: [...document.images].filter((i) => !i.complete && !i.closest("dialog") && new URL(i.src).origin === location.origin).length,
    noAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
    links: [...document.querySelectorAll("a[href]:not(.leaflet-container a)")].map((a) => a.getAttribute("href")),
  }));
  check(!errors.length, `${name} ${route}: ${errors[0]}`); check(r.overflow <= 0, `${name} ${route}: overflows by ${r.overflow}px`);
  check(!r.broken.length, `${name} ${route}: broken ${r.broken}`); check(!r.pending, `${name} ${route}: ${r.pending} images never loaded`); check(!r.noAlt, `${name} ${route}: image without alt`);
  if (!["/admin/", "/espace/", "/connexion/", "/blog/article/"].includes(route)) check(r.h1 === 1, `${name} ${route}: ${r.h1} h1`);
  r.links.forEach((l) => l.startsWith("/") && links.add(l.split(/[?#]/)[0]));
  check(!r.links.includes("#"), `${name} ${route}: dead "#" link`);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${name}${route.replaceAll("/", "_")}.jpg`), type: "jpeg", quality: 60, fullPage: true });
  await p.close();
}
async function pool(ctx, name) {
  const queue = [...routes];
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await visit(ctx, name, queue.shift()); }));
}

async function features(ctx) {
  const p = await ctx.newPage();
  const count = (s) => p.locator(s).count();
  const go = (r) => p.goto(BASE + r, { waitUntil: "load" });
  await go("/centres/");
  await p.waitForSelector(".pin"); check((await count(".pin")) === 49, "centres: 49 markers");
  await p.getByRole("searchbox").fill("koume"); await p.waitForTimeout(150);
  check((await count("main li.tile")) === (await count(".pin")) && (await count(".pin")) === 2, `centres: search "koume" gives ${await count(".pin")}`);
  await p.getByRole("searchbox").fill(""); await p.getByRole("button", { name: "Centre missionnaire", exact: true }).click(); await p.waitForTimeout(150);
  check((await count(".pin")) === 13, `centres: mission filter gives ${await count(".pin")}`);
  await p.locator("main li.tile button").first().click(); check((await count(".leaflet-popup")) === 1, "centres: popup");
  await p.getByRole("button", { name: "Le plus proche de moi" }).click(); await p.getByText("Centres classés").waitFor({ timeout: 4000 }).catch(() => fail("centres: geolocation"));
  await go("/sermons/");
  await p.getByRole("searchbox").fill("andoseh"); check((await count("main li.tile")) === 2, "sermons: search");
  await p.getByRole("searchbox").fill("zzz"); check(await p.getByText("Aucun message ne correspond").isVisible(), "sermons: empty state");
  await go("/medias/");
  await p.locator("main li button").first().click(); await p.keyboard.press("ArrowRight");
  check(await p.getByText("(2 / 56)").isVisible(), "gallery: keyboard"); await p.keyboard.press("Escape"); check((await count("dialog[open]")) === 0, "gallery: escape");
  await p.getByRole("button", { name: /Voir plus/ }).click(); check((await count("main li button")) === 36, "gallery: load more");
  await go("/recherche/?q=priere"); check((await count("main li a")) > 5, "search: results");
  await go("/blog/"); await p.getByRole("button", { name: "Missions", exact: true }).click(); check((await count("main li")) === 1, "blog: filter");
  await go("/programmes/");
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: /Ajouter/ }).first().click()]); check(dl.suggestedFilename().endsWith(".ics"), "calendar file");
  await go("/nous-rejoindre/?souhait=centre"); check((await p.getByLabel("Je souhaite", { exact: true }).inputValue()) === "Ouvrir un centre dans ma localité", "join: preset");
  await go("/blog/article/?slug=la-priere-qui-transforme-les-nations"); check(await p.getByRole("heading", { level: 1 }).isVisible(), "live article");
  await p.close();
}
async function mobileMenu(ctx) {
  const p = await ctx.newPage(); await p.goto(BASE);
  await p.getByRole("button", { name: "Ouvrir le menu" }).click();
  await p.locator("dialog summary", { hasText: "Notre église" }).click(); await p.locator("dialog a", { hasText: "Nos centres" }).click();
  await p.waitForURL("**/centres/"); await p.waitForTimeout(200); check((await p.locator("dialog[open]").count()) === 0, "mobile menu closes"); await p.close();
}

try {
  const desk = await context({ viewport: { width: 1440, height: 900 }, permissions: ["geolocation"], geolocation: { latitude: 4.43, longitude: 14.36 } });
  const phone = await context({ viewport: { width: 375, height: 780 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await Promise.all([pool(desk, "desktop"), pool(phone, "mobile"), features(desk), mobileMenu(phone)]);
  for (const l of links) check(existsSync(path.join("out", l, "index.html")) || (/\.\w+$/.test(l) && existsSync(path.join("out", l))), `dead link: ${l}`);
} catch (e) { fail(e.message); } finally { await browser.close(); server.kill(); }
console.log(failures.length ? "FAILED\n" + failures.join("\n") : `PASSED: ${routes.length} pages x 2 screens, ${links.size} internal links, features`);
process.exit(failures.length ? 1 : 0);
