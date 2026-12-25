"use client";
import { CalendarPlus, MapPin, Radio } from "lucide-react";
import { useSyncExternalStore, type CSSProperties } from "react";
import { countdown, hour, nextProgram, toIcs, weekBars, weekMinute } from "@/lib/schedule";
import { comma, dayName, download } from "@/lib/utils";
import { Reveal } from "./motion";
import { L, useI18n, useLive, useSettings } from "./providers";

// The clock ticks every 20 s; null while the static page hydrates.
let now: number | null = null;
const subscribe = (cb: () => void) => {
  const tick = () => { now = Date.now(); cb(); };
  tick();
  const id = setInterval(tick, 20_000);
  return () => clearInterval(id);
};
const useNow = () => useSyncExternalStore(subscribe, () => now, () => null);

export function NextProgram() {
  const { t, lang } = useI18n(), programs = useLive("programs"), s = useSettings();
  const at = useNow();
  const n = at ? nextProgram(programs, new Date(at)) : null;
  const onAir = s.live_active?.trim().toLowerCase() === "oui";
  return (
    <div className="flex min-h-[92px] flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl bg-night/80 px-6 py-5 text-white ring-1 ring-white/20 backdrop-blur-md">
      {n ? (
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-ember">
            {n.live && <span className="live-dot size-2 rounded-full bg-ember" aria-hidden />}
            {n.live ? t("En ce moment") : t("Prochain rendez-vous, dans {time}", { time: countdown(n.start.getTime() - at!, t) })}
          </p>
          <p className="mt-1 font-display text-xl font-semibold">{n.program.title}</p>
          <p className="text-white/80">{dayName(n.program.day_of_week, lang)}{comma(lang)}<bdi>{hour(n.program.start_time)} – {hour(n.program.end_time)}</bdi>, {n.program.location}</p>
        </div>
      ) : <p className="text-white/80">{t("Un rendez-vous chaque semaine avec le QG.")}</p>}
      {onAir ? <a href={s.live_url || s.youtube} target="_blank" rel="noopener noreferrer" className="btn-brick"><Radio className="size-5" aria-hidden />{t("Suivre le direct")}</a> : <L href="/programmes/" className="btn-glass">{t("Voir la semaine")}</L>}
    </div>
  );
}

const HOURS = [0, 6, 12, 18, 24];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

/** The church's week drawn hour by hour, so that the nights of prayer stand out. */
export function WeekClock() {
  const { t, lang } = useI18n(), programs = useLive("programs");
  const at = useNow();
  const m = at ? weekMinute(new Date(at)) : null;
  const live = at ? nextProgram(programs, new Date(at)) : null;
  const bars = weekBars(programs);
  return (
    <div className="rounded-2xl bg-night p-5 text-white sm:p-8">
      <Reveal effect="fade" className="hidden md:block" dir="ltr" aria-hidden>
        <div className="relative ml-28 h-7 text-sm text-white/70">
          {HOURS.map((h) => <span key={h} className="absolute -translate-x-1/2" style={{ left: `${(h / 24) * 100}%` }}>{h}h</span>)}
        </div>
        {ORDER.map((d, row) => {
          const today = m !== null && Math.floor(m / 1440) === d;
          return (
            <div key={d} className="flex items-center border-t border-white/10 py-1.5">
              <span className={`w-28 shrink-0 ${today ? "font-semibold text-ember" : "text-white/80"}`}>{dayName(d, lang)}</span>
              <div className="relative h-11 flex-1 rounded-md bg-[linear-gradient(90deg,#040c1f,#040c1f_20%,#143260_32%,#143260_72%,#040c1f_84%)]">
                {[6, 12, 18].map((h) => <span key={h} className="absolute inset-y-0 w-px bg-white/10" style={{ left: `${(h / 24) * 100}%` }} />)}
                {bars.filter((b) => b.day === d).map((b) => {
                  const on = live?.live && live.program === b.program;
                  return (
                    <span key={b.program.slug + b.from} title={b.program.title} className={`bar absolute inset-y-1 flex items-center overflow-hidden rounded px-1.5 text-xs font-semibold leading-tight ${on ? "bg-ember text-night" : "bg-brick text-white"}`} style={{ left: `${(b.from / 1440) * 100}%`, width: `${((b.to - b.from) / 1440) * 100}%`, "--i": row } as CSSProperties}>
                      <span className="line-clamp-2">{b.program.title}</span>
                    </span>
                  );
                })}
                {today && <span className="absolute -inset-y-0.5 w-0.5 bg-white" style={{ left: `${((m % 1440) / 1440) * 100}%` }} />}
              </div>
            </div>
          );
        })}
      </Reveal>
      <ul className="divide-y divide-white/10 md:mt-6 md:grid md:grid-cols-2 md:gap-x-10 md:divide-y-0 lg:grid-cols-3">
        {[...programs].sort((a, b) => ORDER.indexOf(a.day_of_week) - ORDER.indexOf(b.day_of_week) || a.start_time.localeCompare(b.start_time)).map((p) => {
          const on = live?.live && live.program === p;
          return (
            <li key={p.slug} className="flex items-start justify-between gap-3 py-4 md:border-t md:border-white/10">
              <div>
                <p className="text-sm text-ember">{dayName(p.day_of_week, lang)}{comma(lang)}<bdi>{hour(p.start_time)} – {hour(p.end_time)}</bdi>{on && <strong className="ms-2 rounded bg-ember px-1.5 py-0.5 text-night">{t("En ce moment")}</strong>}</p>
                <h3 className="mt-0.5 text-lg font-semibold text-white">{p.title}</h3>
                {p.description && <p className="text-[0.95rem] text-white/75">{p.description}</p>}
                <p className="mt-1 flex items-center gap-1.5 text-sm text-white/75"><MapPin className="size-4" aria-hidden />{p.location}</p>
              </div>
              <button type="button" aria-label={t("Ajouter « {title} » à mon agenda", { title: p.title })} title={t("Ajouter à mon agenda")} className="grid size-11 shrink-0 place-items-center rounded-lg border border-white/20 hover:bg-white/10"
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
