import type { Field } from "@/lib/blocks";
import { m, type Lang, type T } from "@/lib/i18n";
import type { CollectionName } from "@/lib/types";
import { CATEGORIES, dayName, formatDate, label } from "@/lib/utils";

export type Row = Record<string, unknown> & { id: string };
type Say = (r: Record<string, unknown>, t: T, lang: Lang) => string;
export type Resource = { table: CollectionName; title: string; add: string; order: [string, boolean]; primary: string; secondary: Say; fields: Field[] };

const published: Field = { name: "is_published", label: m("Visible sur le site"), type: "bool", fallback: true };
const order: Field = { name: "sort_order", label: m("Ordre d’affichage"), type: "number", fallback: 0 };
const days = { 1: m("Lundi"), 2: m("Mardi"), 3: m("Mercredi"), 4: m("Jeudi"), 5: m("Vendredi"), 6: m("Samedi"), 0: m("Dimanche") };
const title: Field = { name: "title", label: m("Titre"), required: true, tr: true };
const description: Field = { name: "description", label: m("Description"), type: "textarea", tr: true };
const image: Field = { name: "image_url", label: m("Photo"), type: "image" };

const KINDS: Record<string, string> = { popup: m("Fenêtre au centre"), card: m("Carte dans le coin"), bar: m("Bandeau en bas") };
const running = (r: Record<string, unknown>) => r.is_published === false ? m("masquée") : r.starts_at && Date.parse(String(r.starts_at)) > Date.now() ? m("à venir") : r.ends_at && Date.parse(String(r.ends_at)) <= Date.now() ? m("terminée") : m("en cours");
export const RESOURCES: Resource[] = [
  { table: "posts", title: m("Articles"), add: m("Nouvel article"), order: ["published_on", false], primary: "title", secondary: (r, t, l) => `${t(label("posts", String(r.category)))}, ${formatDate(String(r.published_on), l)}${r.publish_at && Date.parse(String(r.publish_at)) > Date.now() ? `, ${t("programmé")}` : ""}`, fields: [
    title, { name: "excerpt", label: m("Résumé"), type: "textarea", tr: true }, { name: "body", label: m("Texte"), type: "rich", required: true, tr: true },
    { name: "category", label: m("Catégorie"), type: "select", options: CATEGORIES.posts, fallback: "nouvelles" }, { name: "author", label: m("Auteur") }, { name: "published_on", label: m("Date"), type: "date", required: true }, { name: "publish_at", label: m("Publier plus tard"), type: "datetime", hint: m("Vide : l’article paraît dès l’enregistrement.") }, image, published] },
  { table: "adverts", title: m("Publicités"), add: m("Nouvelle publicité"), order: ["sort_order", true], primary: "title", secondary: (r, t, l) => `${t(KINDS[String(r.kind)])}, ${t(running(r))}${r.ends_at ? `, ${t("jusqu’au {date}", { date: formatDate(String(r.ends_at), l, { dateStyle: "medium", timeZone: undefined }) })}` : ""}`, fields: [
    { name: "kind", label: m("Forme"), type: "select", options: KINDS, fallback: "popup" }, title, { name: "body", label: m("Texte"), type: "textarea", tr: true }, { ...image, label: m("Affiche ou photo"), tr: true, hint: m("Une affiche par langue : passez d’une langue à l’autre en haut de la page pour ajouter chacune.") }, { name: "image_shared", label: m("Photo sans texte : la montrer dans toutes les langues"), type: "bool", fallback: false },
    { name: "cta_label", label: m("Texte du bouton"), tr: true }, { name: "cta_href", label: m("Lien du bouton"), type: "link" }, { name: "theme", label: m("Couleur"), type: "select", options: { night: m("Nuit"), blue: m("Bleu"), brick: m("Brique"), white: m("Blanc") }, fallback: "night" },
    { name: "page", label: m("Page où elle apparaît"), type: "page" }, { name: "starts_at", label: m("Début"), type: "datetime", hint: m("Vide : tout de suite.") }, { name: "ends_at", label: m("Fin"), type: "datetime", hint: m("Vide : sans limite.") },
    { name: "frequency", label: m("Si le visiteur la ferme, la montrer à nouveau"), type: "select", options: { daily: m("Le lendemain"), weekly: m("Une semaine plus tard"), always: m("À chaque visite"), once: m("Jamais") }, fallback: "daily" }, { name: "delay_s", label: m("Apparaît après (secondes)"), type: "number", fallback: 3 }, order, published] },
  { table: "sermons", title: m("Sermons"), add: m("Nouveau sermon"), order: ["preached_on", false], primary: "title", secondary: (r, t, l) => `${r.speaker}, ${formatDate(String(r.preached_on), l)}${r.youtube_id ? "" : `, ${t("vidéo manquante")}`}`, fields: [
    title, { name: "speaker", label: m("Orateur"), required: true, tr: true }, { name: "summary", label: m("Résumé"), type: "textarea", tr: true },
    { name: "category", label: m("Catégorie"), type: "select", options: CATEGORIES.sermons, fallback: "culte" }, { name: "preached_on", label: m("Date"), type: "date", required: true }, { name: "duration_min", label: m("Durée (minutes)"), type: "number" },
    { name: "youtube_id", label: m("Vidéo YouTube"), type: "youtube", hint: m("Collez le lien de la vidéo.") }, { name: "audio_url", label: m("Audio (MP3)"), type: "file" }, { name: "notes_url", label: m("Notes (PDF)"), type: "file" }, image,
    { name: "is_featured", label: m("Sermon de la semaine"), type: "bool", fallback: false }, published] },
  { table: "programs", title: m("Programmes"), add: m("Nouveau programme"), order: ["day_of_week", true], primary: "title", secondary: (r, _t, l) => `${dayName(Number(r.day_of_week), l)}, ${String(r.start_time).slice(0, 5)} – ${String(r.end_time).slice(0, 5)}`, fields: [
    title, description, { name: "day_of_week", label: m("Jour"), type: "select", options: days, fallback: "0" },
    { name: "start_time", label: m("Début"), type: "time", required: true }, { name: "end_time", label: m("Fin"), type: "time", required: true, hint: m("Une heure de fin plus petite que le début signifie le lendemain.") }, { name: "location", label: m("Lieu"), required: true, tr: true }, published] },
  { table: "events", title: m("Événements"), add: m("Nouvel événement"), order: ["starts_at", false], primary: "title", secondary: (r, _t, l) => formatDate(String(r.starts_at), l, { dateStyle: "long", timeStyle: "short", timeZone: undefined }), fields: [
    title, description, { name: "starts_at", label: m("Début"), type: "datetime", required: true }, { name: "ends_at", label: m("Fin"), type: "datetime" }, { name: "location", label: m("Lieu"), tr: true }, image, published] },
  { table: "gallery_items", title: m("Galerie"), add: m("Nouvelle photo"), order: ["sort_order", true], primary: "caption", secondary: (r, t) => t(label("gallery", String(r.category))), fields: [
    { ...image, required: true }, { name: "caption", label: m("Légende"), required: true, tr: true }, { name: "category", label: m("Catégorie"), type: "select", options: CATEGORIES.gallery, fallback: "cultes" }, order, published] },
  { table: "centres", title: m("Centres"), add: m("Nouveau centre"), order: ["distance_km", true], primary: "name", secondary: (r, t) => `${r.locality}, ${t("{n} km du QG", { n: Number(r.distance_km) })}`, fields: [
    { name: "name", label: m("Nom"), required: true, tr: true }, { name: "type", label: m("Type"), type: "select", options: CATEGORIES.centres, fallback: "local" }, { name: "pastor", label: m("Pasteur"), tr: true }, { name: "locality", label: m("Localité"), required: true, tr: true }, { name: "address", label: m("Adresse"), tr: true }, { name: "phone", label: m("Téléphone") },
    { name: "distance_km", label: m("Distance du QG (km)"), type: "number", step: "0.1", fallback: 0 }, { name: "lat", label: m("Latitude"), type: "number", step: "any", required: true }, { name: "lng", label: m("Longitude"), type: "number", step: "any", required: true, hint: m("Dans Google Maps, appui long sur le lieu : les deux nombres s’affichent.") }, published] },
  { table: "departments", title: m("Départements"), add: m("Nouveau département"), order: ["sort_order", true], primary: "name", secondary: (r, t) => t(label("departments", String(r.field))), fields: [
    { name: "name", label: m("Nom"), required: true, tr: true }, { name: "acronym", label: m("Sigle") }, description, { name: "field", label: m("Domaine"), type: "select", options: CATEGORIES.departments, fallback: "service" }, order, published] },
];

/** Settings grouped as on the screen; "tr" values exist in every language. */
export const SETTINGS: { title: string; fields: (Field & { name: string })[] }[] = [
  { title: m("Identité"), fields: [{ name: "logo_url", label: m("Logo"), type: "image" }, { name: "site_name", label: m("Nom du site"), tr: true }, { name: "site_tagline", label: m("Sous-titre du site"), tr: true }, { name: "footer_about", label: m("Présentation en bas de page"), type: "textarea", tr: true }] },
  { title: m("Apparence"), fields: [{ name: "color_brand", label: m("Couleur principale"), type: "color" }, { name: "color_accent", label: m("Couleur des boutons"), type: "color" }, { name: "color_dark", label: m("Couleur sombre"), type: "color" }, { name: "animations", label: m("Animations du site"), type: "bool" }] },
  { title: m("Direct"), fields: [{ name: "live_active", label: m("Un direct est en cours"), type: "bool", hint: m("Le bouton « Suivre le direct » apparaît aussitôt sur le site.") }, { name: "live_url", label: m("Lien du direct"), type: "link", hint: m("Vide : la chaîne YouTube.") }] },
  { title: m("Coordonnées"), fields: [{ name: "address", label: m("Adresse"), tr: true }, { name: "phone_1", label: m("Téléphone principal") }, { name: "phone_2", label: m("Téléphone secondaire") }, { name: "whatsapp", label: m("WhatsApp (chiffres uniquement)") }, { name: "email", label: m("E-mail de contact") }] },
  { title: m("Réseaux sociaux"), fields: [{ name: "youtube", label: "YouTube", type: "link" }, { name: "facebook", label: "Facebook", type: "link" }, { name: "tiktok", label: "TikTok", type: "link" }] },
  { title: m("Dons"), fields: [{ name: "donation_info", label: m("Moyens de versement affichés sur la page Dons"), type: "textarea", tr: true }] },
];

const inbox = { nouveau: m("Nouveau"), en_cours: m("En cours"), traite: m("Traité"), archive: m("Archivé") };
export type Inbox = { table: string; title: string; status?: Record<string, string>; heading: Say; columns: [string, string][] };
export const INBOXES: Inbox[] = [
  { table: "contact_messages", title: m("Messages"), status: inbox, heading: (r) => `${r.first_name} ${r.last_name ?? ""}`, columns: [["recipient", m("Destinataire")], ["email", m("E-mail")], ["phone", m("Téléphone")], ["locality", m("Localité")], ["message", m("Message")]] },
  { table: "prayer_requests", title: m("Demandes de prière"), status: inbox, heading: (r, t) => t(String(r.subject)), columns: [["name", m("Nom")], ["contact", m("Contact")], ["wants_contact", m("Souhaite être contacté")], ["message", m("Demande")]] },
  { table: "join_requests", title: m("Nouveaux venus"), status: inbox, heading: (r) => String(r.full_name), columns: [["interest", m("Souhait")], ["phone", m("Téléphone")], ["email", m("E-mail")], ["locality", m("Localité")], ["centre", m("Centre")], ["message", m("Message")]] },
  { table: "donations", title: m("Dons"), status: { promesse: m("Promesse"), confirme: m("Confirmé"), annule: m("Annulé") }, heading: (r, _t, l) => `${Number(r.amount_xaf).toLocaleString(l)} FCFA`, columns: [["full_name", m("Nom")], ["purpose", m("Affectation")], ["phone", m("Téléphone")], ["email", m("E-mail")], ["message", m("Message")]] },
  { table: "newsletter_subscribers", title: m("Abonnés"), heading: (r) => String(r.email), columns: [] },
];
