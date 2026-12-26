import { describe, expect, it } from "vitest";
import { seed, seedRows } from "../src/lib/content";
import { countdown, nextProgram, toIcs, weekBars } from "../src/lib/schedule";
import { BLOCKS } from "../src/lib/blocks";
import { LANG_CODES, href, localizeRow, pick, resolve, trim, advertIn } from "../src/lib/i18n";
import { RESERVED, seedNav, seedPages, seedSections } from "../src/lib/pages";
import { dayName, distanceKm, plain, readingTime, matches, slugify, toCsv, youtubeId } from "../src/lib/utils";

const programs = seedRows("programs");
const at = (local: string) => new Date(`${local}:00+01:00`); // Bertoua time

describe("schedule", () => {
  it("finds the Sunday service while it is running", () => {
    const n = nextProgram(programs, at("2026-12-27T09:00"))!;
    expect(n.program.slug).toBe("culte-dimanche");
    expect(n.live).toBe(true);
    expect(n.start).toEqual(at("2026-12-27T08:30"));
    expect(n.end).toEqual(at("2026-12-27T12:00"));
  });
  it("keeps the Wednesday night live after midnight, until 05:00", () => {
    expect(nextProgram(programs, at("2026-12-24T04:59"))).toMatchObject({ live: true, program: { slug: "nuit-vision" }, start: at("2026-12-23T22:00") });
    expect(nextProgram(programs, at("2026-12-24T05:00"))).toMatchObject({ live: false, program: { slug: "soiree-priere" } });
  });
  it("wraps from Sunday to Monday", () => {
    expect(nextProgram(programs, at("2026-12-27T23:00"))).toMatchObject({ live: false, program: { slug: "nuit-pasteurs" }, start: at("2026-12-28T00:00") });
  });
  it("handles a session crossing the end of the week", () => {
    const sat = [{ day_of_week: 6, start_time: "22:00", end_time: "05:00" }];
    expect(nextProgram(sat, at("2026-12-27T02:00"))).toMatchObject({ live: true, start: at("2026-12-26T22:00") });
  });
  it("returns null without programs", () => expect(nextProgram([], new Date())).toBeNull());
  it("splits a night into two bars", () => {
    expect(weekBars(programs).filter((b) => b.program.slug === "nuit-vision").map((b) => [b.day, b.from, b.to])).toEqual([[3, 1320, 1440], [4, 0, 300]]);
  });
  it("formats countdowns", () => {
    expect([countdown(90 * 60_000), countdown(5 * 60_000), countdown(26 * 3_600_000)]).toEqual(["1 h 30", "5 min", "1 j 2 h"]);
  });
  it("exports UTC calendar files", () => {
    const ics = toIcs({ uid: "x", title: "Culte, QG", start: at("2026-12-27T08:30"), end: at("2026-12-27T12:00"), weekly: true });
    expect(ics).toContain("DTSTART:20261227T073000Z");
    expect(ics).toContain("SUMMARY:Culte\\, QG");
    expect(ics).toContain("RRULE:FREQ=WEEKLY");
  });
});

describe("utils", () => {
  it("searches without accents and in any word order", () => {
    expect(matches("koume centre", "Centre CMCI Koumé")).toBe(true);
    expect(matches("yaounde", "Koumé")).toBe(false);
    expect(matches("", "x")).toBe(true);
  });
  it("makes slugs", () => expect(slugify("L’œuvre à Bertoua !")).toBe("l-oeuvre-a-bertoua"));
  it("reads YouTube IDs", () => {
    for (const u of ["dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ?t=1", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/live/dQw4w9WgXcQ"])
      expect(youtubeId(u)).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://example.com")).toBeNull();
  });
  it("neutralises formulas in CSV", () => expect(toCsv([{ a: '=HYPERLINK("x")' }])).toContain(`"'=HYPERLINK(""x"")"`));
  it("measures distances", () => expect(distanceKm({ lat: 4.5786, lng: 13.6846 }, { lat: 3.848, lng: 11.502 })).toBeCloseTo(255, -1));
});

describe("content", () => {
  it("migrates everything from the old site", () => {
    expect([seed.centres.length, seed.posts.length, seed.departments.length, seed.programs.length, seed.sermons.length]).toEqual([49, 6, 12, 6, 10]);
  });
  it("has unique slugs and existing images", async () => {
    const { existsSync } = await import("node:fs");
    for (const rows of Object.values(seed)) {
      expect(new Set(rows.map((r) => r.slug)).size).toBe(rows.length);
      for (const r of rows) if ("image_url" in r && r.image_url) expect(existsSync(`public${r.image_url}`), r.image_url).toBe(true);
    }
  });
});

describe("languages", () => {
  it("falls back to French, then to any language", () => {
    expect(pick({ fr: "Prière", ko: "기도" }, "ko")).toBe("기도");
    expect(pick({ fr: "Prière", ko: "" }, "ko")).toBe("Prière");
    expect(pick({ en: "Prayer" }, "ar")).toBe("Prayer");
    expect(pick(null, "en")).toBe("");
  });
  it("resolves nested section content and leaves the rest alone", () => {
    expect(resolve({ image: "/x.webp", items: [{ title: { fr: "Un", en: "One" }, n: 1 }], empty: {} }, "en")).toEqual({ image: "/x.webp", items: [{ title: "One", n: 1 }], empty: {} });
  });
  it("keeps a displayable text when it is written in another language only, or empty", () => {
    const content = { title: { fr: "Un", en: "One", es: "Uno" }, button: { en: "Go" }, button2: { en: "" } };
    expect(resolve(trim(content, "ar"), "ar")).toEqual({ title: "Un", button: "Go", button2: "" });
    expect(trim({ translations: { en: { title: "One" }, es: { title: "Uno" } } }, "es")).toEqual({ translations: { es: { title: "Uno" } } });
    expect(trim({ translations: { en: { title: "One" } } }, "ar")).toEqual({ translations: {} });
  });
  it("shows an advert only in the languages it is written in, with their own poster", () => {
    const ad = { title: "Fête", body: "Venez", cta_label: "Voir", image_url: "/fr.webp", image_shared: false, translations: { en: { title: "Feast", image_url: "/en.webp" }, ko: { title: "축제" }, es: { body: "Vengan" } } };
    expect(advertIn(ad, "fr")).toMatchObject({ title: "Fête", image_url: "/fr.webp" });
    expect(advertIn(ad, "en")).toMatchObject({ title: "Feast", body: null, cta_label: null, image_url: "/en.webp" });
    expect(advertIn(ad, "ko")).toMatchObject({ title: "축제", image_url: null });
    expect(advertIn({ ...ad, image_shared: true }, "ko")).toMatchObject({ image_url: "/fr.webp" });
    expect([advertIn(ad, "es"), advertIn(ad, "ar")]).toEqual([null, null]);
  });
  it("localises a row field by field", () => {
    const row = { title: "Culte", description: "Louange", translations: { en: { title: "Service", description: "" } } };
    expect(localizeRow(row, "en")).toMatchObject({ title: "Service", description: "Louange" });
    expect(localizeRow(row, "fr")).toMatchObject({ title: "Culte" });
  });
  it("prefixes internal links and refuses unsafe ones", () => {
    expect([href("/dons/", "zh"), href("/en/dons/", "zh"), href("/admin/", "zh"), href("https://x.org", "zh"), href("tel:+237", "zh")]).toEqual(["/zh/dons/", "/en/dons/", "/admin/", "https://x.org", "tel:+237"]);
    expect([href("javascript:alert(1)", "fr"), href("//evil.org", "fr"), href("", "fr")]).toEqual(["#", "#", "#"]);
  });
  it("names days in every language", () => expect(LANG_CODES.map((l) => dayName(0, l))).toEqual(["Dimanche", "Sunday", "Domingo", "الأحد", "星期日", "일요일"]));
});

describe("starting pages", () => {
  const pages = new Set(seedPages.map((p) => p.slug));
  it("only uses known sections, on existing pages", () => {
    for (const s of seedSections) { expect(BLOCKS[s.type], s.type).toBeDefined(); expect(pages.has(s.page), s.page).toBe(true); }
    for (const p of pages) expect(seedSections.some((s) => s.page === p), p).toBe(true);
  });
  it("only fills fields the admin can edit", () => {
    for (const s of seedSections) for (const k of Object.keys(s.content)) expect(BLOCKS[s.type].fields.map((f) => f.name), `${s.type}.${k}`).toContain(k);
  });
  it("has menus that lead somewhere", () => {
    for (const n of seedNav) if (n.href.startsWith("/") && n.href !== "/") expect(pages.has(n.href.split("/")[1]) || RESERVED.includes(n.href.split("/")[1]), n.href).toBe(true);
  });
  it("redirects every page address without a language", async () => {
    const { readFileSync } = await import("node:fs");
    const listed = readFileSync("public/.htaccess", "utf8").match(/\^\((a-propos[^)]*)\)/)![1].split("|");
    for (const p of pages) if (p !== "accueil") expect(listed).toContain(p);
  });
});

describe("articles", () => {
  it("removes the marks for summaries and previews", () => expect(plain("## Titre\n\nUn **mot** [ici](/dons/)\n\n- a\n- b\n\n@[video](dQw4w9WgXcQ)\n\n[[Venir]](/contact/)")).toBe("Titre Un mot ici a b Venir"));
  it("estimates the reading time, also without spaces between words", () => { expect(readingTime("mot ".repeat(600))).toBe(3); expect(readingTime("祷".repeat(1500))).toBe(3); expect(readingTime("")).toBe(1); });
});
