// Source of truth for the starting content. It is used twice:
//  1. scripts/generate-seed.ts turns it into the Supabase seed migration;
//  2. the site shows it when Supabase is not configured or not reachable.
import { LANG_CODES, isText, type Lang } from "./i18n.ts";
import { seedNav, seedPages, seedSections } from "./pages.ts";
import { TRANSLATED, type Collections } from "./types.ts";
import ar from "../i18n/ar/content.json" with { type: "json" };
import en from "../i18n/en/content.json" with { type: "json" };
import es from "../i18n/es/content.json" with { type: "json" };
import ko from "../i18n/ko/content.json" with { type: "json" };
import zh from "../i18n/zh/content.json" with { type: "json" };
import centres from "./centres.json" with { type: "json" };
import posts from "./posts.json" with { type: "json" };

type Seed<K extends keyof Collections> = Omit<Collections[K], "id" | "is_published" | "translations">[];

const departments: Seed<"departments"> = (
  [
    ["umpj", "Université Mondiale de Prière et de Jeûne", "UMPJ", "Former des croyants à une vie de prière et de jeûne.", "priere"],
    ["ecsd", "École de la Connaissance et du Service de Dieu", "ECSD", "Connaître Dieu et apprendre à le servir.", "formation"],
    ["cpjcm", "Centre de Prière et de Jeûne pour la Conquête du Monde", "CPJCM", "Porter les nations par la prière et le jeûne.", "priere"],
    ["cpscm", "Centre de Prière Stratégique pour la Conquête du Monde", "CPSCM", "Soutenir l’œuvre par une intercession stratégique.", "priere"],
    ["communication", "Centre de Communication", null, "Diffuser le message par l’image, le son et le web.", "communication"],
    ["misericorde", "Département des Œuvres de Miséricorde", null, "Servir ceux qui sont dans le besoin.", "service"],
    ["cph", "Christian Publishing House", "CPH", "Publier et diffuser les livres du ministère.", "communication"],
    ["hope-clinic", "Hope Clinic", null, "Prendre soin de la santé des personnes.", "service"],
    ["universite-ztf", "Université ZTF", null, "L’enseignement supérieur au service de l’appel de Dieu.", "formation"],
    ["world-conquest-science", "World Conquest Science", null, "Mettre la science au service de la mission.", "formation"],
    ["institutions-academiques", "Institutions Académiques ZTF", null, "Instruire et former les plus jeunes.", "formation"],
    ["finances", "Département des Finances", null, "Gérer avec fidélité les ressources confiées à l’œuvre.", "administration"],
  ] as const
).map(([slug, name, acronym, description, field], i) => ({ slug, name, acronym, description, field, sort_order: i + 1 }));

const programs: Seed<"programs"> = [
  { slug: "nuit-pasteurs", title: "Nuit de prière des pasteurs du QG", description: "Les pasteurs du QG ouvrent la semaine dans la prière.", day_of_week: 1, start_time: "00:00", end_time: "06:00", location: "Koumé" },
  { slug: "chefs-departement", title: "Réunion des chefs de département", description: "Coordination des départements du QG.", day_of_week: 1, start_time: "16:00", end_time: "22:00", location: "Ndoumbi" },
  { slug: "enseignement", title: "Enseignement", description: "Étude de la Parole, ouverte à tous.", day_of_week: 2, start_time: "17:00", end_time: "19:00", location: "Koumé" },
  { slug: "nuit-vision", title: "Nuit de prière de la vision", description: "Une nuit d’intercession pour la vision et les nations.", day_of_week: 3, start_time: "22:00", end_time: "05:00", location: "Koumé" },
  { slug: "soiree-priere", title: "Soirée de prière", description: "Un temps de prière pour terminer la semaine.", day_of_week: 5, start_time: "18:00", end_time: "21:00", location: "Koumé" },
  { slug: "culte-dimanche", title: "Culte du dimanche", description: "Louange, Parole et communion fraternelle.", day_of_week: 0, start_time: "08:30", end_time: "12:00", location: "Koumé" },
];

const T = "Pasteur Alphonse Tawet", A = "Pasteur Theodore Andoseh", N = "Pasteur Nicolas Akoa", W = "Équipe de Louange QG";
const imgT = "/images/pasteur-tawet-enseigne.webp", imgA = "/images/theodore-andoseh.webp", imgN = "/images/papa-nico.webp", imgW = "/images/louange-chanteuse.webp";
const sermons: Seed<"sermons"> = (
  [
    ["es-tu-une-lampe-devant-dieu", "Es-tu une lampe devant Dieu ?", T, "2026-05-17", null, "culte", imgT],
    ["autorite-du-croyant", "L’autorité du croyant", T, "2025-05-01", 58, "culte", "/images/pasteur-tawet-micro.webp"],
    ["la-priere-qui-transforme", "La prière qui transforme", A, "2025-05-01", 72, "enseignement", imgA],
    ["disciples-dans-les-nations", "Disciples dans les nations", N, "2025-05-01", 45, "priere", imgN],
    ["onction-du-serviteur", "L’onction du serviteur", T, "2025-04-01", 52, "culte", imgT],
    ["vision-et-mandat-apostolique", "Vision et mandat apostolique", A, "2025-04-01", 65, "enseignement", imgA],
    ["vivre-par-l-esprit", "Vivre par l’Esprit", T, "2025-04-01", 48, "priere", "/images/pasteur-tawet-micro.webp"],
    ["que-ta-gloire-remplisse-la-terre", "Que ta gloire remplisse la terre", W, "2025-03-01", 90, "louange", imgW],
    ["mission-region-de-l-est", "Mission Région de l’Est", N, "2025-03-01", 55, "enseignement", imgN],
    ["adoration-et-intercession", "Adoration et intercession", W, "2025-03-01", 120, "louange", "/images/adoration.webp"],
  ] as const
).map(([slug, title, speaker, preached_on, duration_min, category, image_url], i) => ({
  slug, title, speaker, preached_on, duration_min, category, image_url,
  summary: i === 0 ? "Ta vie préserve-t-elle ou éteint-elle la lumière de Dieu ? La parole de Dieu a le pouvoir de faire naître dans le Royaume et le pouvoir de multiplier." : null,
  youtube_id: null, audio_url: null, notes_url: null, is_featured: i === 0,
}));

const singers = [39, 40, 42, 43, 44];
const captions: Record<number, string> = {
  1: "L’équipe média en service", 5: "Le Pasteur Alphonse Tawet enseigne", 24: "Les enfants rassemblés devant l’assemblée", 25: "Prière pour les enfants",
  26: "Un moment de joie avec les enfants", 27: "Le pasteur accueille des membres de l’assemblée", 28: "L’assemblée réunie avec les enfants", 29: "À genoux dans la prière",
  36: "Mains levées dans l’adoration", 37: "Un temps de prière", 39: "L’équipe de louange", 40: "Louange en action", 42: "Danse et louange", 43: "Danse et louange", 44: "L’équipe de louange",
};
const g = (slug: string, caption: string, category: string) => ({ slug, image_url: `/images/${slug}.webp`, caption, category });
const gallery_items: Seed<"gallery_items"> = [
  g("hero-assemblee", "L’assemblée debout dans la prière", "conferences"),
  g("louange-chanteuse", "Louange pendant la conférence", "louange"),
  g("adoration", "Adoration", "louange"),
  g("priere-assemblee", "Un temps de prière pendant la conférence", "conferences"),
  g("assemblee-debout", "L’assemblée en prière", "conferences"),
  g("enseignement-duo", "Enseignement et interprétation", "conferences"),
  g("mega-eglise-chantier", "La Mega Église en construction, août 2023", "archives"),
  g("qg-exterieur", "Les bâtiments du QG, septembre 2023", "archives"),
  g("qg-entree", "L’entrée du QG", "archives"),
  g("qg-salle", "Une salle de réunion du QG", "archives"),
  ...Array.from({ length: 46 }, (_, i) => i + 1).map((n) => ({
    ...g(`galerie/culte-${String(n).padStart(2, "0")}`, captions[n] ?? "Culte du dimanche 17 mai 2026", singers.includes(n) ? "louange" : "cultes"),
    slug: `culte-${String(n).padStart(2, "0")}`,
  })),
].map((x, i) => ({ ...x, sort_order: i + 1 }));

const site_settings: Seed<"site_settings"> = (
  [
    ["address", "Adresse", "Avenue Z.T. Fomum, B.P. 385, Koumé, Bertoua, Cameroun"],
    ["phone_1", "Téléphone principal", "+237 651 852 025"],
    ["phone_2", "Téléphone secondaire", "+237 695 698 836"],
    ["whatsapp", "WhatsApp (chiffres uniquement)", "237651852025"],
    ["email", "E-mail de contact", "contact@cmcibertoua.com"],
    ["youtube", "Chaîne YouTube", "https://www.youtube.com/@CMCIBERTOUA"],
    ["facebook", "Page Facebook", "https://web.facebook.com/profile.php?id=61590332641456"],
    ["tiktok", "Compte TikTok (lien public)", ""],
    ["live_url", "Lien du direct (vide = chaîne YouTube)", ""],
    ["live_active", "Direct en cours ? (oui / non)", "non"],
    ["logo_url", "Logo", "/logo.webp"],
    ["site_name", "Nom du site", "CMCI Bertoua"],
    ["site_tagline", "Sous-titre du site", "Église du Quartier Général"],
    ["footer_about", "Présentation en bas de page", "Église du Quartier Général, Province Spirituelle du QG. Pour la conquête des nations pour Jésus, depuis le cœur de Bertoua."],
    ["color_brand", "Couleur principale", "#0a4fa3"],
    ["color_accent", "Couleur des boutons", "#a9452a"],
    ["color_dark", "Couleur sombre", "#081733"],
    ["animations", "Animations du site (oui / non)", "oui"],
    ["donation_info", "Moyens de versement affichés sur la page Dons", ""],
  ] as const
).map(([slug, label, value]) => ({ slug, label, value }));

export const seed: { [K in keyof Collections]: Seed<K> } = {
  pages: seedPages, sections: seedSections, nav_items: seedNav, ui_texts: [],
  centres: centres.map((c) => ({ ...c, phone: null })) as Seed<"centres">,
  departments, programs, events: [], sermons, posts, gallery_items, site_settings, adverts: [],
};

const DICT: Record<Exclude<Lang, "fr">, Record<string, string>> = { en, es, ar, zh, ko };
const OTHERS = LANG_CODES.filter((l) => l !== "fr") as Exclude<Lang, "fr">[];
const CENTRE = { en: "CMCI $1 Centre", es: "Centro CMCI $1", ar: "مركز CMCI $1", zh: "CMCI $1 中心", ko: "CMCI $1 센터" };
const translate = (fr: string, l: Exclude<Lang, "fr">) => DICT[l][fr] ?? (/^Centre CMCI /.test(fr) ? fr.replace(/^Centre CMCI (.+)$/, CENTRE[l]) : undefined);

// Localities are kept as written on the spot, except the city that other languages already spell.
const BERTOUA: Partial<Record<Lang, string>> = { ar: "بيرتوا", zh: "贝尔图阿", ko: "베르투아" };
const place = (fr: string, l: Exclude<Lang, "fr">) => fr.replace("Bertoua", BERTOUA[l] ?? "Bertoua");

/** Adds the other languages to every {fr: "…"} found inside a value. */
function expand(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(expand);
  if (isText(v) && v.fr) return Object.assign({ fr: v.fr }, ...OTHERS.map((l) => (translate(v.fr!, l) ? { [l]: translate(v.fr!, l) } : {})));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, expand(x)]));
  return v;
}

/** The starting rows of a table with their translations. */
export function translatedSeed(name: keyof Collections): Record<string, unknown>[] {
  const fields = TRANSLATED[name];
  return seed[name].map((row) => {
    const r = row as Record<string, unknown>;
    if (!fields) return expand(r) as Record<string, unknown>;
    const translations = Object.fromEntries(OTHERS.map((l) => [l, Object.fromEntries(fields.flatMap((f) => { const t = typeof r[f] === "string" && (name === "centres" && f === "locality" ? place(r[f] as string, l) : translate(r[f] as string, l)); return t ? [[f, t]] : []; }))]).filter(([, v]) => Object.keys(v as object).length));
    return { ...r, translations };
  });
}
export const seedRows = <K extends keyof Collections>(name: K) => translatedSeed(name).map((r) => ({ ...r, id: r.slug, is_published: true })) as unknown as Collections[K][];
