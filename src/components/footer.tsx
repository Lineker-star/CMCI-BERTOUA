"use client";
import { ArrowUp } from "lucide-react";
import { Newsletter } from "./forms";
import { Facebook, TikTok, YouTube } from "./icons";
import { Reveal } from "./motion";
import { L, useI18n, useNav, useSettings } from "./providers";

export function Footer() {
  const s = useSettings(), nav = useNav(), { t } = useI18n();
  const social = [[s.youtube, "YouTube", YouTube], [s.facebook, "Facebook", Facebook], [s.tiktok, "TikTok", TikTok]] as const;
  const cols = [["footer_1", t("Découvrir")], ["footer_2", t("Vivre la foi")]] as const;
  return (
    <footer className="bg-night text-white/80">
      <div className="wrap grid gap-8 border-b border-white/15 py-14 lg:grid-cols-2 lg:items-center">
        <Reveal><h2 className="text-3xl font-bold text-white sm:text-4xl">{t("Restez connecté au QG")}</h2><p className="mt-2 max-w-md text-lg">{t("Nos messages, programmes et actualités, directement dans votre boîte mail.")}</p></Reveal>
        <Reveal delay={120}><Newsletter /></Reveal>
      </div>
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-10 py-14 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
        <div className="max-lg:col-span-2 sm:max-lg:flex sm:max-lg:items-center sm:max-lg:gap-8">
          <img src={s.logo_url || "/logo.webp"} alt="" width={64} height={64} className="size-16 rounded-xl bg-white object-contain p-1" loading="lazy" />
          <p className="mt-5 max-w-xs leading-relaxed sm:max-lg:mt-0">{s.footer_about}</p>
          <div className="mt-5 flex gap-2 sm:max-lg:ms-auto sm:max-lg:mt-0">{social.map(([href, name, Icon]) => href && <a key={name} href={href} aria-label={name} target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center rounded-lg border border-white/20 transition hover:-translate-y-1 hover:bg-white hover:text-ink"><Icon /></a>)}</div>
        </div>
        {cols.map(([loc, title]) => (
          <nav key={loc} aria-label={title}>
            <h3 className="font-semibold text-white">{title}</h3>
            <ul className="mt-3">{nav.filter((n) => n.location === loc).map((n) => <li key={n.slug}><L href={n.href} className="foot-link">{String(n.label)}</L></li>)}</ul>
          </nav>
        ))}
        <div className="max-lg:col-span-2">
          <h3 className="font-semibold text-white">{t("Contact")}</h3>
          <address className="mt-3 not-italic leading-relaxed">
            <p>{s.address}</p>
            {[s.phone_1, s.phone_2].map((p) => p && <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="block py-1.5 hover:text-white hover:underline pointer-coarse:py-2.5"><bdi dir="ltr">{p}</bdi></a>)}
            <a href={`mailto:${s.email}`} className="block py-1.5 hover:text-white hover:underline pointer-coarse:py-2.5">{s.email}</a>
          </address>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-5 text-sm">
          <p>© {new Date().getFullYear()} {s.site_name}. {t("Tous droits réservés.")}</p>
          <div className="flex items-center gap-5"><L href="/confidentialite/" className="hover:text-white hover:underline">{t("Confidentialité")}</L>
            <button type="button" onClick={() => scrollTo({ top: 0, behavior: "smooth" })} aria-label={t("Revenir en haut")} className="grid size-11 place-items-center rounded-full border border-white/25 transition hover:-translate-y-1 hover:bg-white hover:text-ink"><ArrowUp className="size-5" /></button></div>
        </div>
      </div>
    </footer>
  );
}
