// Source of truth for the starting content. It is used twice:
//  1. scripts/generate-seed.ts turns it into the Supabase seed migration;
//  2. the site shows it when Supabase is not configured or not reachable.
import type { Collections } from "./types";
import centres from "./centres.json" with { type: "json" };
import posts from "./posts.json" with { type: "json" };

type Seed<K extends keyof Collections> = Omit<Collections[K], "id" | "is_published">[];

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
    ["donation_info", "Moyens de versement affichés sur la page Dons", ""],
    ["stat_nations", "Chiffre : nations CMCI", "155"],
    ["stat_membres", "Chiffre : membres dans le monde", "6M+"],
    ["stat_centres", "Chiffre : centres locaux", "40+"],
    ["stat_localites", "Chiffre : localités couvertes", "100+"],
    ["stat_rayon", "Chiffre : rayon d’action", "100 km"],
    ["stat_provinces", "Chiffre : provinces au Cameroun", "22"],
  ] as const
).map(([slug, label, value]) => ({ slug, label, value }));

export const seed: { [K in keyof Collections]: Seed<K> } = {
  centres: centres.map((c) => ({ ...c, phone: null })) as Seed<"centres">,
  departments, programs, events: [], sermons, posts, gallery_items, site_settings,
};

export function seedRows<K extends keyof Collections>(name: K): Collections[K][] {
  return seed[name].map((r) => ({ ...r, id: r.slug, is_published: true })) as unknown as Collections[K][];
}
