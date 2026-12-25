export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "'").toLowerCase();
/** Accent-insensitive: every word of the query must appear in one of the fields. */
export const matches = (query: string, ...fields: (string | null | undefined)[]) => {
  const text = norm(fields.filter(Boolean).join(" "));
  return norm(query).split(/\s+/).every((w) => text.includes(w));
};
export const formatDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", ...opts }).format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso));
export const slugify = (s: string) => norm(s).replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
/** Accepts a YouTube link or a bare ID. */
export const youtubeId = (s: string) => s.trim().match(/^[\w-]{11}$/)?.[0] ?? s.match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/)?.[1] ?? null;
export const duration = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`);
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
  posts: { enseignement: "Enseignement", missions: "Missions", nouvelles: "Nouvelles", ressources: "Ressources", societe: "Société", temoignage: "Témoignage" },
  sermons: { culte: "Culte", enseignement: "Enseignement", priere: "Nuit de prière", louange: "Louange" },
  gallery: { cultes: "Cultes du dimanche", nuits: "Nuits de prière", conferences: "Conférences", missions: "Missions", activites: "Activités", archives: "Archives", louange: "Louange" },
  centres: { main: "Centre principal", local: "Centre local", mission: "Centre missionnaire" },
  departments: { priere: "Prière", formation: "Formation", service: "Service", communication: "Communication", administration: "Administration" },
} as const;
export const label = (group: keyof typeof CATEGORIES, key: string) => (CATEGORIES[group] as Record<string, string>)[key] ?? key;
