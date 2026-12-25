"use client";
import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Advert } from "@/lib/types";
import { L, useI18n, useLive } from "./providers";

const THEMES: Record<string, [box: string, button: string, quiet: string]> = {
  night: ["bg-night text-white/85", "btn-brick", "text-white hover:bg-white/15"], blue: ["bg-blue text-white/90", "btn-white", "text-white hover:bg-white/15"],
  brick: ["bg-brick text-white/90", "btn-white", "text-white hover:bg-white/15"], white: ["bg-white text-body", "btn-brick", "text-ink hover:bg-sky"],
};
type View = Pick<Advert, "kind" | "title" | "body" | "image_url" | "cta_label" | "cta_href" | "theme">;

/** One advert, drawn the same way on the site and in the admin preview. */
export function AdvertView({ ad, onClose, onClick }: { ad: View; onClose?: () => void; onClick?: () => void }) {
  const { t } = useI18n(), [box, button, quiet] = THEMES[ad.theme] ?? THEMES.night, light = ad.theme === "white";
  const head = light ? "text-ink" : "text-white";
  const close = <button type="button" onClick={onClose} aria-label={t("Fermer")} className={`grid size-11 shrink-0 place-items-center rounded-lg transition-colors ${quiet}`}><X className="size-5" /></button>;
  const action = ad.cta_label && ad.cta_href && <L href={ad.cta_href} onClick={onClick} className={`${button} ${ad.kind === "popup" ? "btn-lg" : ""}`}>{ad.cta_label}</L>;
  if (ad.kind === "bar") return (
    <div className={`flex items-center gap-3 px-4 py-2.5 shadow-2xl sm:px-8 ${box}`}>
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-5 gap-y-2"><p><strong className={`font-display font-semibold ${head}`}>{ad.title}</strong>{ad.body && <span className="ms-3 hidden md:inline">{ad.body}</span>}</p>{action}</div>{close}
    </div>
  );
  if (ad.kind === "card") return (
    <div className={`relative overflow-hidden rounded-2xl shadow-2xl shadow-ink/30 ${light ? "border border-line" : ""} ${box}`}>
      {ad.image_url && <img src={ad.image_url} alt="" className="max-h-52 w-full object-cover" />}
      <div className="p-5"><div className="flex items-start gap-2"><h2 className={`flex-1 text-lg font-semibold leading-snug ${head}`}>{ad.title}</h2><div className="-me-2 -mt-2">{close}</div></div>{ad.body && <p className="mt-1 whitespace-pre-line leading-relaxed">{ad.body}</p>}{action && <div className="mt-4">{action}</div>}</div>
    </div>
  );
  return (
    <div className={`relative overflow-hidden rounded-2xl ${ad.image_url ? "md:grid md:grid-cols-2 md:items-center" : ""} ${box}`}>
      {ad.image_url && <img src={ad.image_url} alt="" className="max-h-[42dvh] w-full object-contain md:max-h-[80dvh]" />}
      <div className="p-7 sm:p-10"><h2 className={`text-3xl font-bold leading-tight sm:text-4xl ${head}`}>{ad.title}</h2>{ad.body && <p className="mt-4 whitespace-pre-line text-lg leading-relaxed">{ad.body}</p>}{action && <div className="mt-7">{action}</div>}</div>
      <div className={`absolute end-3 top-3 rounded-lg ${light ? "bg-white" : "bg-night/70"}`}>{close}</div>
    </div>
  );
}

const DAYS: Record<string, number> = { always: 0, daily: 1, weekly: 7, once: 36_500 };
const key = (a: Advert) => `${a.id}:${a.updated_at ?? ""}`; // an edited advert is shown again
const seen = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem("adverts") ?? "{}"); } catch { return {}; } };
const remember = (a: Advert) => { try { const old = Object.entries(seen()).filter(([k]) => !k.startsWith(a.id)).slice(-40); localStorage.setItem("adverts", JSON.stringify({ ...Object.fromEntries(old), [key(a)]: Date.now() })); } catch { /* private mode */ } };
const track = (a: Advert, click: boolean) => { supabase?.rpc("track_advert", { p_id: a.id, p_click: click }).then(() => {}); };

/** Shows at most one pop-up, one card and one bar at a time, at the pace chosen in the admin. */
export function Adverts() {
  const rows = useLive("adverts"), path = usePathname().replace(/^\/[a-z]{2}(?=\/)/, "") || "/";
  const [now, setNow] = useState(0), [ready, setReady] = useState<Record<string, true>>({}), [closed, setClosed] = useState<Record<string, true>>({});
  const quiet = /^\/(connexion|espace)\//.test(path);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the visitor's date and memory are unknown at build time
  useEffect(() => { if (window.parent === window) setNow(Date.now()); }, []);
  const due = useMemo(() => {
    if (!now || quiet) return [];
    const past = seen();
    return rows.filter((a) => (!a.page || a.page === path) && (!a.starts_at || Date.parse(a.starts_at) <= now) && (!a.ends_at || Date.parse(a.ends_at) > now) && !(past[key(a)] && now - past[key(a)] < DAYS[a.frequency] * 86_400_000));
  }, [rows, path, now, quiet]);
  const [popup, card, bar] = (["popup", "card", "bar"] as const).map((k) => due.find((a) => a.kind === k && !closed[a.id]));
  const waiting = [popup, card, bar].filter((a) => a && !ready[a.id]).map((a) => `${a!.id}|${a!.delay_s}`).join();
  useEffect(() => {
    const timers = waiting.split(",").filter(Boolean).map((w) => { const [id, s] = w.split("|"); return setTimeout(() => setReady((o) => ({ ...o, [id]: true })), Number(s) * 1000); });
    return () => timers.forEach(clearTimeout);
  }, [waiting]);
  const close = (a: Advert) => { remember(a); setClosed((o) => ({ ...o, [a.id]: true })); };
  const show = (a?: Advert): a is Advert => !!a && !!ready[a.id];
  return (
    <>
      {show(popup) && <Popup key={popup.id} ad={popup} onClose={() => close(popup)} />}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col">
        {show(card) && <aside className="ad-rise pointer-events-auto mx-4 mb-4 self-end sm:w-96"><Seen ad={card} /><AdvertView ad={card} onClose={() => close(card)} onClick={() => { track(card, true); close(card); }} /></aside>}
        {show(bar) && <aside className="ad-rise pointer-events-auto"><Seen ad={bar} /><AdvertView ad={bar} onClose={() => close(bar)} onClick={() => track(bar, true)} /></aside>}
      </div>
    </>
  );
}
function Seen({ ad }: { ad: Advert }) {
  const done = useRef("");
  useEffect(() => { if (done.current !== ad.id) { done.current = ad.id; track(ad, false); } }, [ad]);
  return null;
}
function Popup({ ad, onClose }: { ad: Advert; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) { d.showModal(); d.focus(); } }, []);
  const shut = () => ref.current?.close();
  return (
    <dialog ref={ref} tabIndex={-1} onClose={onClose} aria-label={ad.title} onClick={(e) => { if (e.target === ref.current) shut(); }} className={`ad-pop m-auto max-h-[92dvh] overflow-y-auto rounded-2xl bg-transparent p-0 outline-none backdrop:bg-night/75 backdrop:backdrop-blur-sm ${ad.image_url ? "w-[min(920px,94vw)]" : "w-[min(600px,94vw)]"}`}>
      <Seen ad={ad} /><AdvertView ad={ad} onClose={shut} onClick={() => { track(ad, true); shut(); }} />
    </dialog>
  );
}
