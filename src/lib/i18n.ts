export const LANGS = {
  fr: { name: "Français", locale: "fr-FR", og: "fr_FR", dir: "ltr" },
  en: { name: "English", locale: "en-GB", og: "en_GB", dir: "ltr" },
  es: { name: "Español", locale: "es-ES", og: "es_ES", dir: "ltr" },
  ar: { name: "العربية", locale: "ar-u-nu-latn-ca-gregory", og: "ar_AR", dir: "rtl" },
  zh: { name: "中文", locale: "zh-CN", og: "zh_CN", dir: "ltr" },
  ko: { name: "한국어", locale: "ko-KR", og: "ko_KR", dir: "ltr" },
} as const;
export type Lang = keyof typeof LANGS;
export const LANG_CODES = Object.keys(LANGS) as Lang[];
export const isLang = (s: string | undefined): s is Lang => !!s && s in LANGS;

/** A text in several languages. French is the reference and the fallback. */
export type I18nText = Partial<Record<Lang, string>>;
export const isText = (v: unknown): v is I18nText => !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every(isLang);
export const pick = (v: I18nText | string | null | undefined, lang: Lang): string => (typeof v === "string" ? v : v ? v[lang] || v.fr || Object.values(v).find(Boolean) || "" : "");

/** Turns every multilingual text inside a value into plain text. */
export function resolve(v: unknown, lang: Lang): unknown {
  if (Array.isArray(v)) return v.map((x) => resolve(x, lang));
  if (isText(v)) return pick(v, lang);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolve(x, lang)]));
  return v;
}

/** Keeps French and the page's language only, to send lighter pages. */
export function trim<V>(v: V, lang: Lang): V {
  if (Array.isArray(v)) return v.map((x) => trim(x, lang)) as V;
  if (!v || typeof v !== "object") return v;
  // A text written in neither of the two keeps what it has: an empty object cannot be displayed.
  if (isText(v) && !v.fr && !v[lang] && Object.values(v).every((x) => typeof x === "string")) return { fr: pick(v, lang) } as V;
  const keep = (k: string) => k === "fr" || k === lang || !isLang(k);
  return Object.fromEntries(Object.entries(v).filter(([k]) => keep(k)).map(([k, x]) => [k, trim(x, lang)])) as V;
}

/** Collections keep French in their columns and the rest in "translations". */
export function localizeRow<T extends object>(row: T, lang: Lang): T {
  const tr = (row as { translations?: Partial<Record<Lang, Record<string, string>>> }).translations?.[lang];
  const out = { ...row } as Record<string, unknown>;
  if (tr) for (const [k, v] of Object.entries(tr)) if (v) out[k] = v;
  for (const [k, v] of Object.entries(row)) if (k !== "translations" && isText(v)) out[k] = pick(v, lang);
  return out as T;
}

/** An advert in one language, or null when it is not written in it: visitors never meet another language than theirs. */
export function advertIn<T extends { title: string; body: string | null; cta_label: string | null; image_url: string | null; image_shared?: boolean }>(ad: T, lang: Lang): T | null {
  if (lang === "fr") return ad;
  const own = (ad as { translations?: Partial<Record<Lang, Partial<Record<"title" | "body" | "cta_label" | "image_url", string>>>> }).translations?.[lang];
  if (!own?.title) return null;
  return { ...ad, title: own.title, body: own.body || null, cta_label: own.cta_label || null, image_url: own.image_url || (ad.image_shared === false ? null : ad.image_url) };
}

/** Marks a French text for translation without translating it on the spot. */
export const m = (s: string) => s;
export type T = (text: string, vars?: Record<string, string | number>) => string;
export const fill = (s: string, vars?: Record<string, string | number>) => (vars ? s.replace(/\{(\w+)\}/g, (x, k) => String(vars[k] ?? x)) : s);

/** Internal links get the language in front; anything unsafe becomes "#". */
export function href(link: string | null | undefined, lang: Lang) {
  if (!link) return "#";
  if (link.startsWith("/") && !link.startsWith("//")) return /^\/(admin|images|fr|en|es|ar|zh|ko)(\/|$)/.test(link) ? link : `/${lang}${link}`;
  return /^(https?:|mailto:|tel:|#)/i.test(link) ? link : "#";
}
