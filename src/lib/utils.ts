import { LANGS, fill, m, type Lang, type T } from "./i18n";
export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "'").toLowerCase();
/** Accent-insensitive: every word of the query must appear in one of the fields. */
export const matches = (query: string, ...fields: (string | null | undefined)[]) => {
  const text = norm(fields.filter(Boolean).join(" "));
  return norm(query).split(/\s+/).every((w) => text.includes(w));
};
export const formatDate = (iso: string, lang: Lang = "fr", opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Intl.DateTimeFormat(LANGS[lang].locale, { timeZone: "UTC", ...opts }).format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso));
/** The separator of a short list, as each language writes it. */
export const comma = (lang: Lang) => (lang === "ar" ? "، " : lang === "zh" ? "，" : ", ");
/** 0 = Sunday */
export const dayName = (d: number, lang: Lang = "fr") => { const s = formatDate(`2026-02-0${d + 1}`, lang, { weekday: "long" }); return s[0].toUpperCase() + s.slice(1); };
export const slugify = (s: string) => norm(s).replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
/** Accepts a YouTube link or a bare ID. */
export const youtubeId = (s: string) => s.trim().match(/^[\w-]{11}$/)?.[0] ?? s.match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/)?.[1] ?? null;
/** The words of an article without its marks. */
export const plain = (s: string) => s.replace(/^@\[video\].*$/gm, "").replace(/!?\[+([^\]]*)\]+\([^)]*\)/g, "$1").replace(/^(#+|>|-|\d+[.)]) /gm, "").replace(/\*+/g, "").replace(/\s+/g, " ").trim();
export const readingTime = (s: string) => { const t = plain(s); return Math.max(1, Math.round(t.split(" ").length / 200 + (t.match(/[\u4e00-\u9fff\uac00-\ud7af]/g)?.length ?? 0) / 500)); };
export const duration = (min: number, t: T = fill) => (min < 60 ? t("{n} min", { n: min }) : t("{h} h {m}", { h: Math.floor(min / 60), m: String(min % 60).padStart(2, "0") }));
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // a spreadsheet must not run it as a formula
    return `"${s.replaceAll('"', '""')}"`;
  };
  return "\ufeff" + [cols.map(cell).join(";"), ...rows.map((r) => cols.map((c) => cell(r[c])).join(";"))].join("\r\n");
}
export function download(name: string, content: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export const CATEGORIES = {
  posts: { enseignement: m("Enseignement"), missions: m("Missions"), nouvelles: m("Nouvelles"), ressources: m("Ressources"), societe: m("Société"), temoignage: m("Témoignage") },
  sermons: { culte: m("Culte"), enseignement: m("Enseignement"), priere: m("Nuit de prière"), louange: m("Louange") },
  gallery: { cultes: m("Cultes du dimanche"), nuits: m("Nuits de prière"), conferences: m("Conférences"), missions: m("Missions"), activites: m("Activités"), archives: m("Archives"), louange: m("Louange") },
  centres: { main: m("Centre principal"), local: m("Centre local"), mission: m("Centre missionnaire") },
  departments: { priere: m("Prière"), formation: m("Formation"), service: m("Service"), communication: m("Communication"), administration: m("Administration") },
} as const;
export const label = (group: keyof typeof CATEGORIES, key: string) => (CATEGORIES[group] as Record<string, string>)[key] ?? key;
const COLORS: [string, string][] = [["color_brand", "--color-blue"], ["color_accent", "--color-brick"], ["color_dark", "--color-night"]];
export const themeVars = (s: Record<string, string>) => Object.fromEntries(COLORS.flatMap(([k, v]) => (/^#[0-9a-f]{6}$/i.test(s[k] ?? "") ? [[v, s[k]]] : [])));
