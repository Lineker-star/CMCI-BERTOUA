import type { Metadata } from "next";
import { LANGS, LANG_CODES, type Lang } from "./i18n";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://cmcibertoua.com").replace(/\/+$/, "");
export const page = (lang: Lang, title: string, description: string, path: string, image = "/og.jpg"): Metadata => ({
  title, description, alternates: { canonical: `/${lang}${path}`, languages: { ...Object.fromEntries(LANG_CODES.map((l) => [l, `/${l}${path}`])), "x-default": `/fr${path}` } },
  openGraph: { title, description, url: `/${lang}${path}`, images: [image], siteName: "CMCI Bertoua", locale: LANGS[lang].og, alternateLocale: LANG_CODES.filter((l) => l !== lang).map((l) => LANGS[l].og), type: "website" },
});
