// Build time only: each page receives the dictionary of its own language.
import ar from "@/i18n/ar/site.json";
import en from "@/i18n/en/site.json";
import es from "@/i18n/es/site.json";
import ko from "@/i18n/ko/site.json";
import zh from "@/i18n/zh/site.json";
import { getCollection } from "./data";
import { fill, type Lang, type T } from "./i18n";
const DICTS: Record<Lang, Record<string, string>> = { fr: {}, en, es, ar, zh, ko };
export const siteDict = (lang: Lang) => DICTS[lang];
export async function getT(lang: Lang): Promise<T> {
  const own = new Map((await getCollection("ui_texts")).map((x) => [x.slug, x.value]));
  return (s, vars) => fill(own.get(s)?.[lang] || DICTS[lang][s] || s, vars);
}
