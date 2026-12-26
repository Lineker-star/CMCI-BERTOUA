"use client";
import { ChevronDown, Menu, Search, UserRound, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LanguageMenu } from "./language";
import { L, useAuth, useI18n, useNav, useSettings } from "./providers";

export function Header() {
  const path = usePathname().replace(/^\/[a-z]{2}(?=\/)/, "");
  const { user } = useAuth();
  const { t } = useI18n();
  const s = useSettings();
  const nav = useNav().filter((n) => n.location === "header");
  const top = nav.filter((n) => !n.parent), kids = (slug: string) => nav.filter((n) => n.parent === slug);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"top" | "down" | "up">("top");
  const dialog = useRef<HTMLDialogElement>(null), bar = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (open) dialog.current?.showModal(); else dialog.current?.close(); }, [open]);
  useEffect(() => {
    let last = scrollY;
    const on = () => {
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      if (y < 40) setState("top"); else if (Math.abs(y - last) > 8) setState(y > last && y > 500 ? "down" : "up");
      if (Math.abs(y - last) > 8) last = y;
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  const active = (slug: string, href: string) => (href === "/" ? path === "/" : [href, ...kids(slug).map((k) => k.href)].some((h) => h.length > 1 && path.startsWith(h)));
  const account = user ? { href: "/espace/", label: t("Mon espace") } : { href: "/connexion/", label: t("Se connecter") };

  return (
    <header data-state={state} className="site-header sticky top-0 z-40">
      <div className="wrap flex h-18 items-center gap-3">
        <L href="/" className="flex items-center gap-3" aria-label={`${s.site_name}, ${t("accueil")}`}>
          <img src={s.logo_url || "/logo.webp"} alt="" width={48} height={48} className="size-12 rounded-lg bg-white object-contain p-0.5" />
          <span className="font-display text-lg font-bold leading-none">{s.site_name}<span className="mt-1 hidden text-xs font-normal opacity-80 sm:block">{s.site_tagline}</span></span>
        </L>
        <nav aria-label={t("Navigation principale")} className="ms-auto hidden xl:block">
          <ul className="flex items-center">
            {top.filter((i) => i.href !== "/").map((i) => (
              <li key={i.slug} className="group relative">
                <L href={i.href} aria-current={active(i.slug, i.href) ? "page" : undefined} className="nav-link flex h-18 items-center gap-1 px-2.5 text-[0.95rem] font-medium">
                  {String(i.label)}{kids(i.slug).length > 0 && <ChevronDown className="size-4 opacity-60 transition-transform duration-300 group-hover:rotate-180" aria-hidden />}
                </L>
                {kids(i.slug).length > 0 && (
                  <ul className="drop-menu absolute start-0 top-full w-64 rounded-xl border border-line bg-white p-2 shadow-2xl shadow-ink/20">
                    {kids(i.slug).map((c) => <li key={c.slug}><L href={c.href} className="block rounded-lg px-3 py-2.5 text-[0.95rem] text-ink transition-[background-color,padding] hover:bg-sky hover:ps-5 hover:text-blue">{String(c.label)}</L></li>)}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="ms-auto flex items-center xl:ms-1">
          <L href="/recherche/" aria-label={t("Rechercher")} className="nav-icon"><Search className="size-5" /></L>
          <div className="hidden sm:block"><LanguageMenu /></div>
          <L href={account.href} aria-label={account.label} title={account.label} className="nav-icon hidden sm:grid"><UserRound className="size-5" /></L>
          <L href="/nous-rejoindre/" className="btn-brick ms-2 hidden md:inline-flex">{t("Nous rejoindre")}</L>
          <button type="button" onClick={() => setOpen(true)} aria-label={t("Ouvrir le menu")} className="nav-icon xl:hidden"><Menu className="size-6" /></button>
        </div>
      </div>
      <span ref={bar} aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-brick rtl:origin-right" />

      <dialog ref={dialog} onClose={() => setOpen(false)} onClick={(e) => (e.target === dialog.current || (e.target as HTMLElement).closest("a")) && setOpen(false)} aria-label={t("Menu")} className="sheet m-0 ms-auto h-dvh max-h-none w-full max-w-none overscroll-contain bg-white p-0 text-body backdrop:bg-night/60 backdrop:backdrop-blur-sm sm:w-[460px] sm:rounded-s-3xl xl:hidden">
        <div className="wrap sticky top-0 z-10 flex h-18 items-center justify-between border-b border-line bg-white">
          <span className="font-display text-lg font-bold text-ink">{t("Menu")}</span>
          <button type="button" onClick={() => setOpen(false)} aria-label={t("Fermer le menu")} className="grid size-11 place-items-center rounded-lg text-ink hover:bg-sky"><X className="size-6" /></button>
        </div>
        <nav aria-label={t("Navigation mobile")} className="wrap py-4">
          <ul className="divide-y divide-line">
            {top.map((i) => (
              <li key={i.slug} className="py-1">
                {!kids(i.slug).length ? <L href={i.href} className="block py-3 font-display text-xl font-semibold text-ink">{String(i.label)}</L> : (
                  <details open={active(i.slug, i.href)} className="group/m">
                    <summary className="flex list-none items-center justify-between py-3 font-display text-xl font-semibold text-ink">{String(i.label)}<ChevronDown className="size-5 transition-transform group-open/m:rotate-180" aria-hidden /></summary>
                    <ul className="pb-3 ps-4">{kids(i.slug).map((c) => <li key={c.slug}><L href={c.href} className="block py-2.5 text-lg">{String(c.label)}</L></li>)}</ul>
                  </details>
                )}
              </li>
            ))}
          </ul>
          <div className="my-6 grid grid-cols-2 gap-3"><L href="/nous-rejoindre/" className="btn-brick">{t("Nous rejoindre")}</L><L href={account.href} className="btn-line">{account.label}</L></div>
          <LanguageMenu inline />
        </nav>
      </dialog>
    </header>
  );
}
