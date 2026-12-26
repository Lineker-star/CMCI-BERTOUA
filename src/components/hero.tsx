"use client";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Words } from "./motion";
import { L, isRtl, useI18n } from "./providers";
import { NextProgram } from "./schedule";
import { Photo } from "./ui";

export type Slide = { title?: string; text?: string; image?: string; position?: string; button?: string; href?: string; button2?: string; href2?: string };
const SECONDS = 7;
const focus = (p?: string) => (p === "top" ? "center 18%" : p === "bottom" ? "center 85%" : "center 45%");

export function HeroSlider({ slides, showNext }: { slides: Slide[]; showNext: boolean }) {
  const { t, lang } = useI18n();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [ready, setReady] = useState(false); // the other photos wait for the first one
  const touch = useRef(0);
  const n = slides.length, at = i % Math.max(1, n);
  const stop = paused || hover;
  useEffect(() => { const id = setTimeout(() => setReady(true), 1500); return () => clearTimeout(id); }, []);
  useEffect(() => {
    if (stop || n < 2 || !document.documentElement.hasAttribute("data-anim")) return;
    const id = setTimeout(() => { if (!document.hidden) setI((at + 1) % n); }, SECONDS * 1000);
    return () => clearTimeout(id);
  }, [at, n, stop]);
  if (!n) return null;
  const move = (d: number) => setI((at + d + n) % n);
  return (
    <section aria-roledescription="carousel" aria-label={t("À la une")} className="hero-top hero-full relative isolate flex flex-col overflow-hidden bg-night text-white"
      onFocus={() => setHover(true)} onBlur={() => setHover(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const d = (e.changedTouches[0].clientX - touch.current) * (isRtl(lang) ? -1 : 1); if (Math.abs(d) > 60) move(d < 0 ? 1 : -1); }}>
      {slides.map((s, k) => (k === 0 || ready) && s.image && (
        <div key={k} className="slide absolute inset-0 -z-20" data-on={k === at}><Photo src={s.image} alt="" priority={k === 0} sizes="100vw" className="h-full w-full" style={{ objectPosition: focus(s.position) }} /></div>
      ))}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/10 to-night/20" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night/75 via-night/25 to-transparent rtl:bg-gradient-to-l" />
      <div className="wrap flex flex-1 flex-col justify-end pb-8 pt-32">
        <div className="grid items-end">
          {slides.map((s, k) => {
            const on = k === at, Tag = k === 0 ? "h1" : "h2";
            return (
              <div key={k} data-on={on} aria-hidden={!on} inert={!on} className="slide-text [grid-area:1/1]">
                <Tag className="display max-w-5xl text-white">{on ? <Words key={at} text={s.title ?? ""} /> : s.title}</Tag>
                {s.text && <p className="late mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-white/90 sm:mt-6 sm:text-xl">{s.text}</p>}
                <div className="late late-2 mt-8 flex flex-wrap gap-3">
                  {s.button && <L href={s.href} className="btn-brick btn-lg">{s.button}</L>}
                  {s.button2 && <L href={s.href2} className="btn-glass btn-lg">{s.button2}</L>}
                </div>
              </div>
            );
          })}
        </div>
        {n > 1 && (
          <div className="mt-10 flex items-center gap-3">
            <div className="flex flex-1 gap-2 sm:max-w-md">
              {slides.map((s, k) => (
                <button key={k} type="button" onClick={() => setI(k)} aria-label={t("Aller à : {title}", { title: s.title ?? String(k + 1) })} aria-current={k === at} className="group h-11 flex-1">
                  <span className="block h-1 overflow-hidden rounded-full bg-white/30 group-hover:bg-white/50"><span className="slide-bar block h-full rounded-full bg-ember" data-state={k < at ? "done" : k === at ? (stop ? "hold" : "run") : "idle"} style={{ animationDuration: `${SECONDS}s` }} /></span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? t("Reprendre le diaporama") : t("Mettre le diaporama en pause")} className="grid size-11 place-items-center rounded-full border border-white/30 hover:bg-white/15">{paused ? <Play className="size-4 fill-current" /> : <Pause className="size-4 fill-current" />}</button>
          </div>
        )}
        {showNext && <div className="mt-5"><NextProgram /></div>}
      </div>
    </section>
  );
}

export function PageHero({ title, text, image, position, showNext }: { title: string; text?: string; image?: string; position?: string; showNext?: boolean }) {
  return (
    <section className="hero-top page-hero relative isolate overflow-hidden bg-night text-white">
      {image && <div className="parallax absolute inset-0 -z-20"><Photo src={image} alt="" priority sizes="100vw" className="kenburns h-full w-full" style={{ objectPosition: focus(position) }} /></div>}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night/90 via-night/45 to-transparent rtl:bg-gradient-to-l" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night/80 to-transparent" />
      <div className="wrap flex min-h-[400px] flex-col justify-end pb-12 pt-32 sm:min-h-[540px] sm:pb-20">
        <h1 className="display-2 max-w-4xl text-white"><Words text={title} /></h1>
        {text && <p className="late mt-6 max-w-2xl text-lg leading-relaxed text-white/90 sm:text-xl">{text}</p>}
        {showNext && <div className="late late-2 mt-8 max-w-3xl"><NextProgram /></div>}
      </div>
    </section>
  );
}
