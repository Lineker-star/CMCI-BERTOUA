import type { Program } from "./types";

export const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const MIN = 60_000, DAY = 1440, WEEK = 7 * DAY;
const OFFSET = 60; // Cameroon is UTC+1 all year

type Slot = Pick<Program, "day_of_week" | "start_time" | "end_time">;
export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const hour = (t: string) => `${t.slice(0, 2)}h${t.slice(3, 5)}`;

export function durationMinutes(p: Slot) {
  const d = toMinutes(p.end_time) - toMinutes(p.start_time);
  return d <= 0 ? d + DAY : d;
}

/** Minutes since Sunday 00:00 in Bertoua, whatever the visitor's time zone. */
export function weekMinute(now: Date) {
  const local = new Date(now.getTime() + OFFSET * MIN);
  return local.getUTCDay() * DAY + local.getUTCHours() * 60 + local.getUTCMinutes();
}

/** The session running now, or else the next one to start. */
export function nextProgram<P extends Slot>(programs: P[], now: Date): { program: P; live: boolean; start: Date; end: Date } | null {
  const m = weekMinute(now);
  const floor = Math.floor(now.getTime() / MIN) * MIN;
  let best: { program: P; live: boolean; start: Date; end: Date; delta: number } | null = null;
  for (const program of programs) {
    const start = program.day_of_week * DAY + toMinutes(program.start_time);
    const length = durationMinutes(program);
    const elapsed = (m - start + WEEK) % WEEK;
    const live = elapsed < length;
    const delta = live ? -elapsed : WEEK - elapsed;
    if (!best || delta < best.delta) {
      const startAt = new Date(floor + delta * MIN);
      best = { program, live, delta, start: startAt, end: new Date(startAt.getTime() + length * MIN) };
    }
  }
  return best;
}

/** Bars to draw on a 7 × 24 h grid; a night that crosses midnight gives two bars. */
export function weekBars<P extends Slot>(programs: P[]) {
  return programs.flatMap((program) => {
    const from = toMinutes(program.start_time), end = from + durationMinutes(program);
    const bars = [{ program, day: program.day_of_week, from, to: Math.min(end, DAY), first: true }];
    if (end > DAY) bars.push({ program, day: (program.day_of_week + 1) % 7, from: 0, to: end - DAY, first: false });
    return bars;
  });
}

export function countdown(ms: number) {
  const m = Math.max(0, Math.ceil(ms / MIN)), d = Math.floor(m / DAY), h = Math.floor((m % DAY) / 60);
  if (d) return `${d} j ${h} h`;
  return h ? `${h} h ${String(m % 60).padStart(2, "0")}` : `${m} min`;
}

const icsDate = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const icsText = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
export function toIcs(e: { uid: string; title: string; location?: string | null; start: Date; end: Date; weekly?: boolean }) {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CMCI Bertoua//FR", "BEGIN:VEVENT", `UID:${e.uid}@cmcibertoua.com`, `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(e.start)}`, `DTEND:${icsDate(e.end)}`, ...(e.weekly ? ["RRULE:FREQ=WEEKLY"] : []),
    `SUMMARY:${icsText(e.title)}`, `LOCATION:${icsText(e.location ?? "Bertoua")}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
