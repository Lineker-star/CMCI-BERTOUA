"use client";
import { Maximize2, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { advertIn } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import type { Advert } from "@/lib/types";
import { L, useI18n, useRaw } from "./providers";

const THEMES: Record<string, [box: string, button: string, quiet: string]> = {
  night: ["bg-night text-white/85", "btn-brick", "text-white hover:bg-white/15"], blue: ["bg-blue text-white/90", "btn-white", "text-white hover:bg-white/15"],
  brick: ["bg-brick text-white/90", "btn-white", "text-white hover:bg-white/15"], white: ["bg-white text-body", "btn-brick", "text-ink hover:bg-sky"],
};
type View = Pick<Advert, "kind" | "title" | "body" | "image_url" | "cta_label" | "cta_href" | "theme">;

/** One advert, drawn the same way on the site and in the admin preview. It adapts to its own width, not to the screen's. */
export function AdvertView({ ad, onClose, onClick, onZoom }: { ad: View; onClose?: () => void; onClick?: () => void; onZoom?: () => void }) {
  const { t } = useI18n(), [box, button, quiet] = THEMES[ad.theme] ?? THEMES.night, light = ad.theme === "white";
  const head = light ? "text-ink" : "text-white", poster = ad.image_url;
  const close = <button type="button" onClick={onClose} aria-label={t("Fermer")} className={`grid size-11 shrink-0 place-items-center rounded-lg transition-colors ${quiet}`}><X className="size-5" /></button>;
  const action = ad.cta_href && <L href={ad.cta_href} onClick={onClick} className={`${button} ${ad.kind === "popup" ? "btn-lg ad-cta w-full @md:w-auto" : ""}`}>{ad.cta_label || t("En savoir plus")}</L>;
  if (ad.kind === "bar") return (
    <div className={`flex items-center gap-2 py-2.5 pe-2 ps-4 shadow-2xl sm:gap-3 sm:px-8 ${box}`}>
      <div className="flex min-w-0 flex-1 items-center justify-between gap-x-5 gap-y-2 sm:justify-center"><p className="min-w-0"><strong className={`line-clamp-2 font-display font-semibold leading-snug md:inline ${head}`}>{ad.title}</strong>{ad.body && <span className="ms-3 hidden lg:inline">{ad.body}</span>}</p>{action && <span className="shrink-0">{action}</span>}</div>{close}
    </div>
  );
  if (ad.kind === "card") return (
    <div className={`relative max-h-[70dvh] overflow-y-auto overscroll-contain rounded-2xl shadow-2xl shadow-ink/30 ${light ? "border border-line" : ""} ${box}`}>
      {poster && <div className="overflow-hidden"><img src={poster} alt="" className="ad-photo max-h-[min(13rem,28dvh)] w-full object-cover" /></div>}
      <div className="p-5"><div className="flex items-start gap-2"><h2 className={`flex-1 text-lg font-semibold leading-snug ${head}`}>{ad.title}</h2><div className="-me-2 -mt-2">{close}</div></div>{ad.body && <p className="mt-1 whitespace-pre-line leading-relaxed">{ad.body}</p>}{action && <div className="mt-4">{action}</div>}</div>
    </div>
  );
  // Long titles are set smaller, so that the button stays in sight.
  const size = ad.title.length > 70 ? "text-2xl @md:text-3xl" : ad.title.length > 32 ? "text-[1.7rem] @md:text-4xl" : "text-4xl @md:text-5xl";
  return (
    <div className="@container relative h-full">
      <div className={`ad-box ad-scroll relative overflow-y-auto overscroll-contain ${poster ? "@2xl:grid @2xl:grid-cols-2 @2xl:overflow-hidden" : ""} ${box}`}>
        {poster && (
          <button type="button" onClick={onZoom} aria-label={t("Agrandir l’affiche")} className="group relative isolate grid w-full cursor-zoom-in place-items-center overflow-hidden outline-offset-[-4px] @2xl:max-h-[90dvh]">
            <img src={poster} alt="" aria-hidden className="ad-glow absolute inset-0 -z-10 size-full scale-125 object-cover opacity-70 blur-2xl" />
            <img src={poster} alt="" className="ad-photo max-h-[min(52dvh,calc(100dvh-20rem))] w-full object-contain @2xl:max-h-[90dvh]" />
            <span className="absolute bottom-3 end-3 grid size-11 place-items-center rounded-full bg-night/75 text-white transition-transform duration-300 group-hover:scale-110"><Maximize2 className="size-5" aria-hidden /></span>
          </button>
        )}
        <div className={`ad-text relative flex flex-col p-6 @md:p-9 ${poster ? "@2xl:max-h-[90dvh] @2xl:overflow-y-auto @2xl:py-14" : "pt-14 text-center @md:px-12 @md:pb-12"} ad-scroll`}>
          <div className="my-auto">
            <span aria-hidden className={`ad-line mb-4 block h-1 w-14 rounded-full ${light ? "bg-brick" : "bg-ember"} ${poster ? "" : "mx-auto"}`} />
            <h2 className={`ad-in font-bold leading-[1.12] ${size} ${head}`}>{ad.title}</h2>
            {ad.body && <p className="ad-in mt-4 whitespace-pre-line leading-relaxed @md:text-lg" style={{ "--i": 1 } as CSSProperties}>{ad.body}</p>}
            {action && <div className={`ad-in sticky bottom-0 -mx-6 -mb-6 mt-3 px-6 pb-6 pt-3 @md:static @md:m-0 @md:mt-8 @md:p-0 ${box.split(" ")[0]}`} style={{ "--i": 2 } as CSSProperties}>{action}</div>}
          </div>
        </div>
      </div>
      <button type="button" onClick={onClose} aria-label={t("Fermer")} className={`absolute end-3 top-3 grid size-11 place-items-center rounded-full shadow-lg transition-transform duration-300 hover:rotate-90 ${light && !poster ? "bg-sky text-ink" : "bg-night/80 text-white ring-1 ring-white/25"}`}><X className="size-5" /></button>
    </div>
  );
}

const DAYS: Record<string, number> = { always: 0, daily: 1, weekly: 7, once: 36_500 };
const key = (a: Advert) => `${a.id}:${a.updated_at ?? ""}`; // an edited advert is shown again
const seen = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem("adverts") ?? "{}"); } catch { return {}; } };
const remember = (a: Advert) => { try { const old = Object.entries(seen()).filter(([k]) => !k.startsWith(a.id)).slice(-40); localStorage.setItem("adverts", JSON.stringify({ ...Object.fromEntries(old), [key(a)]: Date.now() })); } catch { /* private mode */ } };
const track = (a: Advert, click: boolean) => { supabase?.rpc("track_advert", { p_id: a.id, p_click: click }).then(() => {}); };

/** Plays the way out, then calls back. */
function leave(el: HTMLElement | null, done: () => void) {
  if (!el || !document.documentElement.hasAttribute("data-anim")) return done();
  el.dataset.leaving = ""; setTimeout(done, 280);
}
/** Follows the finger and dismisses past a third of the way, or on a quick flick. */
function useSwipe(ref: RefObject<HTMLElement | null>, axis: "x" | "y", dismiss: () => void) {
  const act = useRef(dismiss);
  useEffect(() => { act.current = dismiss; });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let x = 0, y = 0, d = 0, at = 0, on = false, off = false;
    const start = (e: TouchEvent) => { x = e.touches[0].clientX; y = e.touches[0].clientY; d = 0; at = e.timeStamp; on = false; off = e.touches.length > 1 || (axis === "y" && innerWidth >= 640) || [...el.querySelectorAll(".ad-scroll")].some((s) => s.scrollTop > 0); };
    const move = (e: TouchEvent) => {
      if (off) return;
      const dx = e.touches[0].clientX - x, dy = e.touches[0].clientY - y, main = axis === "x" ? dx : dy, other = axis === "x" ? dy : dx;
      if (!on) { if (Math.hypot(dx, dy) < 8) return; if (Math.abs(main) < Math.abs(other) || (axis === "y" && main < 0)) { off = true; return; } on = true; el.style.transition = "none"; }
      e.preventDefault(); d = axis === "y" ? Math.max(0, main) : main;
      el.style.translate = axis === "x" ? `${d}px 0` : `0 ${d}px`;
    };
    const end = (e: TouchEvent) => {
      if (!on) return;
      on = false; el.style.transition = "translate 0.28s cubic-bezier(0.2, 0.7, 0.2, 1)";
      const far = (axis === "x" ? el.offsetWidth : el.offsetHeight) / 3, fast = Math.abs(d) / Math.max(1, e.timeStamp - at) > 0.6;
      if (Math.abs(d) > far || (fast && Math.abs(d) > 40)) { el.style.translate = axis === "x" ? `${Math.sign(d) * 120}vw 0` : "0 110%"; setTimeout(() => act.current(), 260); }
      else el.style.translate = "0 0";
    };
    el.addEventListener("touchstart", start, { passive: true }); el.addEventListener("touchmove", move, { passive: false }); el.addEventListener("touchend", end); el.addEventListener("touchcancel", end);
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", end); el.removeEventListener("touchcancel", end); };
  }, [ref, axis]);
}

/** Shows at most one pop-up, one card and one bar at a time, at the pace chosen in the admin. */
export function Adverts() {
  const { lang } = useI18n(), raw = useRaw("adverts"), rows = useMemo(() => raw.map((a) => advertIn(a, lang)).filter((a) => a !== null), [raw, lang]);
  const path = usePathname().replace(/^\/[a-z]{2}(?=\/)/, "") || "/";
  const [now, setNow] = useState(0), [ready, setReady] = useState<Record<string, "full" | "text">>({}), [closed, setClosed] = useState<Record<string, true>>({});
  const quiet = /^\/(connexion|espace)\//.test(path);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the visitor's date and memory are unknown at build time
  useEffect(() => { if (window.parent === window) setNow(Date.now()); }, []);
  const due = useMemo(() => {
    if (!now || quiet) return [];
    const past = seen();
    return rows.filter((a) => (!a.page || a.page === path) && (!a.starts_at || Date.parse(a.starts_at) <= now) && (!a.ends_at || Date.parse(a.ends_at) > now) && !(past[key(a)] && now - past[key(a)] < DAYS[a.frequency] * 86_400_000));
  }, [rows, path, now, quiet]);
  const [popup, card, bar] = (["popup", "card", "bar"] as const).map((k) => due.find((a) => a.kind === k && !closed[a.id]));
  const waiting = [popup, card, bar].filter((a) => a && !ready[a.id]).map((a) => `${a!.id}|${a!.delay_s}|${encodeURI(a!.image_url ?? "").replaceAll(",", "%2C")}`).join();
  useEffect(() => {
    let gone = false;
    const timers = waiting.split(",").filter(Boolean).map((w) => {
      const [id, s, src] = w.split("|"), show = (how: "full" | "text") => { if (!gone) setReady((o) => ({ ...o, [id]: how })); };
      // The poster is downloaded first: on a slow network the window never opens half empty.
      const photo = src ? new Promise<"full" | "text">((ok) => { const i = new Image(); i.onload = () => ok("full"); i.onerror = () => ok("text"); i.src = decodeURI(src.replaceAll("%2C", ",")); }) : Promise.resolve("full" as const);
      return setTimeout(() => photo.then(show), Number(s) * 1000);
    });
    return () => { gone = true; timers.forEach(clearTimeout); };
  }, [waiting]);
  const close = (a: Advert) => { remember(a); setClosed((o) => ({ ...o, [a.id]: true })); };
  const show = (a?: Advert): a is Advert => !!a && !!ready[a.id];
  const drawn = (a: Advert) => (ready[a.id] === "text" ? { ...a, image_url: null } : a); // a broken picture is left out
  return (
    <>
      {show(popup) && <Popup key={popup.id} ad={drawn(popup)} onClose={() => close(popup)} />}
      <div className="pointer-events-none fixed inset-x-0 bottom-(--tabbar) z-40 flex flex-col">
        {show(card) && !show(popup) && <Corner key={card.id} ad={drawn(card)} onClose={() => close(card)} className="mx-4 mb-4 self-end sm:w-96" />}
        {show(bar) && <Corner key={bar.id} ad={bar} onClose={() => close(bar)} keep />}
      </div>
    </>
  );
}
function Seen({ ad }: { ad: Advert }) {
  const done = useRef("");
  useEffect(() => { if (done.current !== ad.id) { done.current = ad.id; track(ad, false); } }, [ad]);
  return null;
}
function Corner({ ad, onClose, className = "", keep = false }: { ad: Advert; onClose: () => void; className?: string; keep?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useSwipe(ref, "x", onClose);
  return (
    <aside ref={ref} aria-label={ad.title} className={`ad-rise pointer-events-auto touch-pan-y ${className}`}>
      <Seen ad={ad} /><AdvertView ad={ad} onClose={() => { remember(ad); leave(ref.current, onClose); }} onClick={() => { track(ad, true); if (!keep) onClose(); }} />
    </aside>
  );
}
/** A sheet at thumb height on phones, a window in the middle elsewhere. */
function Popup({ ad, onClose }: { ad: Advert; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), photo = useRef<HTMLDialogElement>(null), { t } = useI18n();
  useEffect(() => { const d = ref.current; if (d && !d.open) { d.showModal(); d.focus(); } }, []);
  const shut = () => { remember(ad); leave(ref.current, () => ref.current?.close()); }; // remembered at once, even if the page is left during the way out
  useSwipe(ref, "y", () => ref.current?.close());
  return (
    <>
      <dialog ref={ref} tabIndex={-1} onClose={onClose} onCancel={(e) => { e.preventDefault(); shut(); }} aria-label={ad.title} onClick={(e) => { if (e.target === ref.current) shut(); }}
        className={`ad-pop m-auto overflow-hidden rounded-3xl bg-transparent p-0 shadow-2xl shadow-black/50 outline-none max-sm:mx-0 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none ${ad.image_url ? "sm:w-[min(980px,94vw)]" : "sm:w-[min(620px,92vw)]"}`}>
        <Seen ad={ad} /><AdvertView ad={ad} onClose={shut} onClick={() => { track(ad, true); ref.current?.close(); }} onZoom={() => photo.current?.showModal()} />
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-2 mx-auto h-1.5 w-12 rounded-full bg-white/80 shadow ring-1 ring-night/30 sm:hidden" />
      </dialog>
      {ad.image_url && (
        <dialog ref={photo} aria-label={ad.title} onClick={() => photo.current?.close()} className="pop m-0 h-dvh max-h-none w-full max-w-none overflow-auto bg-night/95 p-0">
          <img src={ad.image_url} alt={ad.title} className="m-auto min-h-dvh w-full object-contain sm:h-dvh" />
          <button type="button" aria-label={t("Fermer")} className="fixed end-4 top-4 grid size-12 place-items-center rounded-full bg-white text-ink shadow-xl"><X className="size-6" /></button>
        </dialog>
      )}
    </>
  );
}
