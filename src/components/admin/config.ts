import { CATEGORIES } from "@/lib/utils";

export type AdminField = {
  name: string; label: string; required?: boolean; hint?: string;
  type?: "text" | "textarea" | "number" | "select" | "date" | "time" | "datetime" | "bool" | "image" | "file" | "youtube";
  options?: Record<string, string>; fallback?: string | number | boolean; step?: string;
};
export type Resource = { table: string; title: string; one: string; order: [string, boolean]; primary: string; secondary: (r: Record<string, unknown>) => string; fields: AdminField[]; fixed?: boolean };

const published: AdminField = { name: "is_published", label: "Visible sur le site", type: "bool", fallback: true };
const order: AdminField = { name: "sort_order", label: "Ordre d’affichage", type: "number", fallback: 0 };
const days = { 1: "Lundi", 2: "Mardi", 3: "Mercredi", 4: "Jeudi", 5: "Vendredi", 6: "Samedi", 0: "Dimanche" };

export const RESOURCES: Resource[] = [
  { table: "posts", title: "Articles", one: "article", order: ["published_on", false], primary: "title", secondary: (r) => `${r.published_on}`, fields: [
    { name: "title", label: "Titre", required: true }, { name: "excerpt", label: "Résumé", type: "textarea" },
    { name: "body", label: "Texte", type: "textarea", required: true, hint: "Laissez une ligne vide entre les paragraphes. « ## » au début d’une ligne crée un intertitre, « - » une liste." },
    { name: "category", label: "Catégorie", type: "select", options: CATEGORIES.posts }, { name: "published_on", label: "Date", type: "date", required: true }, { name: "image_url", label: "Image", type: "image" }, published] },
  { table: "sermons", title: "Sermons", one: "sermon", order: ["preached_on", false], primary: "title", secondary: (r) => `${r.speaker}, ${r.preached_on}${r.youtube_id ? "" : ", vidéo manquante"}`, fields: [
    { name: "title", label: "Titre", required: true }, { name: "speaker", label: "Orateur", required: true }, { name: "summary", label: "Résumé", type: "textarea" },
    { name: "category", label: "Catégorie", type: "select", options: CATEGORIES.sermons }, { name: "preached_on", label: "Date", type: "date", required: true }, { name: "duration_min", label: "Durée (minutes)", type: "number" },
    { name: "youtube_id", label: "Vidéo YouTube", type: "youtube", hint: "Collez le lien de la vidéo." }, { name: "audio_url", label: "Audio (MP3)", type: "file" }, { name: "notes_url", label: "Notes (PDF)", type: "file" }, { name: "image_url", label: "Image", type: "image" },
    { name: "is_featured", label: "Sermon de la semaine", type: "bool", fallback: false }, published] },
  { table: "programs", title: "Programmes", one: "programme", order: ["day_of_week", true], primary: "title", secondary: (r) => `${days[r.day_of_week as 0]}, ${String(r.start_time).slice(0, 5)} à ${String(r.end_time).slice(0, 5)}`, fields: [
    { name: "title", label: "Titre", required: true }, { name: "description", label: "Description", type: "textarea" }, { name: "day_of_week", label: "Jour", type: "select", options: days },
    { name: "start_time", label: "Début", type: "time", required: true }, { name: "end_time", label: "Fin", type: "time", required: true, hint: "Une heure de fin plus petite que le début signifie le lendemain." }, { name: "location", label: "Lieu", required: true }, published] },
  { table: "events", title: "Événements", one: "événement", order: ["starts_at", false], primary: "title", secondary: (r) => new Date(String(r.starts_at)).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }), fields: [
    { name: "title", label: "Titre", required: true }, { name: "description", label: "Description", type: "textarea" }, { name: "starts_at", label: "Début", type: "datetime", required: true }, { name: "ends_at", label: "Fin", type: "datetime" }, { name: "location", label: "Lieu" }, { name: "image_url", label: "Image", type: "image" }, published] },
  { table: "gallery_items", title: "Galerie", one: "photo", order: ["sort_order", true], primary: "caption", secondary: (r) => (CATEGORIES.gallery as Record<string, string>)[String(r.category)], fields: [
    { name: "image_url", label: "Photo", type: "image", required: true }, { name: "caption", label: "Légende", required: true }, { name: "category", label: "Catégorie", type: "select", options: CATEGORIES.gallery }, order, published] },
  { table: "centres", title: "Centres", one: "centre", order: ["distance_km", true], primary: "name", secondary: (r) => `${r.locality}, ${r.distance_km} km`, fields: [
    { name: "name", label: "Nom", required: true }, { name: "type", label: "Type", type: "select", options: { local: CATEGORIES.centres.local, mission: CATEGORIES.centres.mission, main: CATEGORIES.centres.main } }, { name: "pastor", label: "Pasteur" }, { name: "locality", label: "Localité", required: true }, { name: "address", label: "Adresse" }, { name: "phone", label: "Téléphone" },
    { name: "distance_km", label: "Distance du QG (km)", type: "number", step: "0.1", fallback: 0 }, { name: "lat", label: "Latitude", type: "number", step: "any", required: true }, { name: "lng", label: "Longitude", type: "number", step: "any", required: true, hint: "Dans Google Maps, appui long sur le lieu : les deux nombres s’affichent." }, published] },
  { table: "departments", title: "Départements", one: "département", order: ["sort_order", true], primary: "name", secondary: (r) => (CATEGORIES.departments as Record<string, string>)[String(r.field)], fields: [
    { name: "name", label: "Nom", required: true }, { name: "acronym", label: "Sigle" }, { name: "description", label: "Description", type: "textarea" }, { name: "field", label: "Domaine", type: "select", options: CATEGORIES.departments }, order, published] },
  { table: "site_settings", title: "Réglages du site", one: "réglage", order: ["label", true], primary: "label", secondary: (r) => String(r.value) || "(vide)", fixed: true, fields: [{ name: "value", label: "Valeur", type: "textarea" }] },
];

const inbox = { nouveau: "Nouveau", en_cours: "En cours", traite: "Traité", archive: "Archivé" };
export type Inbox = { table: string; title: string; status?: Record<string, string>; heading: (r: Record<string, unknown>) => string; columns: [string, string][] };
export const INBOXES: Inbox[] = [
  { table: "contact_messages", title: "Messages", status: inbox, heading: (r) => `${r.first_name} ${r.last_name ?? ""}`, columns: [["recipient", "Destinataire"], ["email", "E-mail"], ["phone", "Téléphone"], ["locality", "Localité"], ["message", "Message"]] },
  { table: "prayer_requests", title: "Prière", status: inbox, heading: (r) => String(r.subject), columns: [["name", "Nom"], ["contact", "Contact"], ["wants_contact", "Souhaite être contacté"], ["message", "Demande"]] },
  { table: "join_requests", title: "Nouveaux venus", status: inbox, heading: (r) => String(r.full_name), columns: [["interest", "Souhait"], ["phone", "Téléphone"], ["email", "E-mail"], ["locality", "Localité"], ["centre", "Centre"], ["message", "Message"]] },
  { table: "donations", title: "Dons", status: { promesse: "Promesse", confirme: "Confirmé", annule: "Annulé" }, heading: (r) => `${Number(r.amount_xaf).toLocaleString("fr-FR")} FCFA`, columns: [["full_name", "Nom"], ["purpose", "Affectation"], ["phone", "Téléphone"], ["email", "E-mail"], ["message", "Message"]] },
  { table: "newsletter_subscribers", title: "Abonnés", heading: (r) => String(r.email), columns: [] },
];
