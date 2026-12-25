"use client";
import { CalendarPlus, MapPin, Radio } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { DAYS, countdown, hour, nextProgram, toIcs, weekBars, weekMinute } from "@/lib/schedule";
import type { Program } from "@/lib/types";
import { download } from "@/lib/utils";
import { useLive, useSettings } from "./providers";

// The clock ticks every 20 s; null while the static page hydrates.
let now: number | null = null;
const subscribe = (cb: () => void) => {
  const tick = () => { now = Date.now(); cb(); };
  tick();
  const t = setInterval(tick, 20_000);
  return () => clearInterval(t);
};
const useNow = () => useSyncExternalStore(subscribe, () => now, () => null);

export function NextProgram({ initial }: { initial: Program[] }) {
  const programs = useLive("programs", initial);
  const s = useSettings();
  const t = useNow();
  const n = t ? nextProgram(programs, new Date(t)) : null;
  const onAir = s.live_active?.trim().toLowerCase() === "oui";
  return (
    <div className="flex min-h-[92px] flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl bg-night/80 px-6 py-5 text-white ring-1 ring-white/20 backdrop-blur-md">
      {n ? (
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-ember">
            {n.live && <span className="live-dot size-2 rounded-full bg-ember" aria-hidden />}
            {n.live ? "En ce moment" : `Prochain rendez-vous, dans ${countdown(n.start.getTime() - t!)}`}
          </p>
          <p className="mt-1 font-display text-xl font-semibold">{n.program.title}</p>
          <p className="text-white/80">{DAYS[n.program.day_of_week]}, {hour(n.program.start_time)} à {hour(n.program.end_time)}, {n.program.location}</p>
        </div>
      ) : <p className="text-white/80">Un rendez-vous chaque semaine avec le QG.</p>}
      {onAir ? <a href={s.live_url || s.youtube} target="_blank" rel="noopener noreferrer" className="btn-brick"><Radio className="size-5" aria-hidden />Suivre le direct</a> : <Link href="/programmes/" className="btn-glass">Voir la semaine</Link>}
    </div>
  );
}

const HOURS = [0, 6, 12, 18, 24];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

/** The church's week drawn hour by hour, so that the nights of prayer stand out. */
export function WeekClock({ initial }: { initial: Program[] }) {
  const programs = useLive("programs", initial);
  const t = useNow();
  const m = t ? weekMinute(new Date(t)) : null;
  const live = t ? nextProgram(programs, new Date(t)) : null;
  const bars = weekBars(programs);
  return (
    <div className="rounded-2xl bg-night p-5 text-white sm:p-8">
      <div className="hidden md:block" aria-hidden>
        <div className="relative ml-28 h-7 text-sm text-white/70">
          {HOURS.map((h) => <span key={h} className="absolute -translate-x-1/2" style={{ left: `${(h / 24) * 100}%` }}>{h}h</span>)}
        </div>
        {ORDER.map((d) => {
          const today = m !== null && Math.floor(m / 1440) === d;
          return (
            <div key={d} className="flex items-center border-t border-white/10 py-1.5">
              <span className={`w-28 shrink-0 ${today ? "font-semibold text-ember" : "text-white/80"}`}>{DAYS[d]}</span>
              <div className="relative h-11 flex-1 rounded-md bg-[linear-gradient(90deg,#040c1f,#040c1f_20%,#143260_32%,#143260_72%,#040c1f_84%)]">
                {[6, 12, 18].map((h) => <span key={h} className="absolute inset-y-0 w-px bg-white/10" style={{ left: `${(h / 24) * 100}%` }} />)}
                {bars.filter((b) => b.day === d).map((b) => {
                  const on = live?.live && live.program === b.program;
                  return (
                    <span key={b.program.slug + b.from} title={b.program.title} className={`absolute inset-y-1 flex items-center overflow-hidden rounded px-1.5 text-xs font-semibold leading-tight ${on ? "bg-ember text-night" : "bg-brick text-white"}`} style={{ left: `${(b.from / 1440) * 100}%`, width: `${((b.to - b.from) / 1440) * 100}%` }}>
                      <span className="line-clamp-2">{b.to - b.from >= 180 ? b.program.title : b.program.title.split(" ").slice(0, 3).join(" ")}</span>
                    </span>
                  );
                })}
                {today && <span className="absolute -inset-y-0.5 w-0.5 bg-white" style={{ left: `${((m % 1440) / 1440) * 100}%` }} />}
              </div>
            </div>
          );
        })}
      </div>
      <ul className="divide-y divide-white/10 md:mt-6 md:grid md:grid-cols-2 md:gap-x-10 md:divide-y-0 lg:grid-cols-3">
        {[...programs].sort((a, b) => ORDER.indexOf(a.day_of_week) - ORDER.indexOf(b.day_of_week) || a.start_time.localeCompare(b.start_time)).map((p) => {
          const on = live?.live && live.program === p;
          return (
            <li key={p.slug} className="flex items-start justify-between gap-3 py-4 md:border-t md:border-white/10">
              <div>
                <p className="text-sm text-ember">{DAYS[p.day_of_week]}, {hour(p.start_time)} à {hour(p.end_time)}{on && ", en ce moment"}</p>
                <h3 className="mt-0.5 text-lg font-semibold text-white">{p.title}</h3>
                {p.description && <p className="text-[0.95rem] text-white/75">{p.description}</p>}
                <p className="mt-1 flex items-center gap-1.5 text-sm text-white/75"><MapPin className="size-4" aria-hidden />{p.location}</p>
              </div>
              <button type="button" aria-label={`Ajouter « ${p.title} » à mon agenda`} title="Ajouter à mon agenda" className="grid size-11 shrink-0 place-items-center rounded-lg border border-white/20 hover:bg-white/10"
                onClick={() => { const n = nextProgram([p], new Date())!; download(`${p.slug}.ics`, toIcs({ uid: p.slug, title: `${p.title} (CMCI Bertoua)`, location: `${p.location}, Bertoua`, start: n.start, end: n.end, weekly: true }), "text/calendar"); }}>
                <CalendarPlus className="size-5" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
