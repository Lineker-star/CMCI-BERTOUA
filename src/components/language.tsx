"use client";
import { Check, Globe } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { LANGS, LANG_CODES } from "@/lib/i18n";
import { useI18n } from "./providers";

export function LanguageMenu({ inline = false }: { inline?: boolean }) {
  const { lang, t } = useI18n();
  const path = usePathname().replace(/^\/(fr|en|es|ar|zh|ko)(?=\/|$)/, "") || "/";
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => { const d = ref.current; if (d?.open && (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(e.target as Node))) d.open = false; };
    document.addEventListener("click", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", close); };
  }, []);
  // Plain links: another language is another document (text direction, fonts).
  const list = LANG_CODES.map((l) => (
    <li key={l}><a href={`/${l}${path}`} hrefLang={l} lang={l} dir={LANGS[l].dir} aria-current={l === lang ? "true" : undefined}
      onClick={(e) => { if (location.search || location.hash) { e.currentTarget.href += location.search + location.hash; } }}
      className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 text-ink hover:bg-sky aria-[current]:font-semibold aria-[current]:text-blue">{LANGS[l].name}{l === lang && <Check className="size-4" aria-hidden />}</a></li>
  ));
  if (inline) return <ul className="grid grid-cols-2 gap-1" aria-label={t("Langue")}>{list}</ul>;
  return (
    <details ref={ref} className="group/lang relative">
      <summary aria-label={t("Langue")} className="nav-icon w-auto list-none gap-1.5 px-2.5 text-sm font-semibold uppercase"><Globe className="size-5" aria-hidden />{lang}</summary>
      <ul className="drop absolute end-0 top-full mt-2 w-48 rounded-xl border border-line bg-white p-2 shadow-2xl shadow-ink/20">{list}</ul>
    </details>
  );
}
