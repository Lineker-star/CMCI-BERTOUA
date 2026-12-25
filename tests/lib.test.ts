import { describe, expect, it } from "vitest";
import { seed, seedRows } from "../src/lib/content";
import { countdown, nextProgram, toIcs, weekBars } from "../src/lib/schedule";
import { distanceKm, matches, slugify, toCsv, youtubeId } from "../src/lib/utils";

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
