// Describes every kind of section. The admin builds its forms from this list and
// src/components/sections.tsx draws them.
import { m } from "./i18n";
import type { CollectionName } from "./types";

export type Field = {
  name: string; label: string;
  type?: "text" | "textarea" | "rich" | "image" | "file" | "link" | "select" | "bool" | "number" | "date" | "time" | "datetime" | "youtube" | "color" | "items" | "page";
  /** Written in each language. */
  tr?: boolean;
  required?: boolean; hint?: string; options?: Record<string, string>; fields?: Field[]; fallback?: string | number | boolean; step?: string;
};
export type Block = { name: string; about: string; fields: Field[]; needs?: CollectionName[] };

const title: Field = { name: "title", label: m("Titre"), tr: true };
const text: Field = { name: "text", label: m("Texte"), type: "textarea", tr: true };
const image: Field = { name: "image", label: m("Photo"), type: "image" };
const button: Field[] = [{ name: "button", label: m("Texte du bouton"), tr: true }, { name: "href", label: m("Lien du bouton"), type: "link" }];
const button2: Field[] = [{ name: "button2", label: m("Texte du second bouton"), tr: true }, { name: "href2", label: m("Lien du second bouton"), type: "link" }];
export const BACKGROUNDS = { white: m("Blanc"), soft: m("Gris bleuté"), night: m("Nuit"), blue: m("Bleu"), brick: m("Brique") };
const background: Field = { name: "background", label: m("Fond"), type: "select", options: BACKGROUNDS, fallback: "white" };
const position: Field = { name: "position", label: m("Cadrage de la photo"), type: "select", options: { center: m("Centre"), top: m("Haut"), bottom: m("Bas") }, fallback: "center" };
const items = (label: string, fields: Field[]): Field => ({ name: "items", label, type: "items", fields });

export const BLOCKS: Record<string, Block> = {
  hero_slider: { name: m("Grand diaporama"), about: m("Photos plein écran qui défilent, avec titre et boutons."), needs: ["programs"], fields: [items(m("Diapositives"), [title, text, image, position, ...button, ...button2]), { name: "show_next", label: m("Afficher le prochain rendez-vous"), type: "bool" }] },
  page_hero: { name: m("En-tête de page"), about: m("Grande photo avec le titre de la page."), needs: ["programs"], fields: [title, text, image, position, { name: "show_next", label: m("Afficher le prochain rendez-vous"), type: "bool" }] },
  text: { name: m("Texte"), about: m("Un titre et un texte libre."), fields: [title, { name: "body", label: m("Texte"), type: "rich", tr: true }, ...button, ...button2, { name: "layout", label: m("Disposition"), type: "select", options: { side: m("Titre à côté du texte"), column: m("En colonne") }, fallback: "side" }, background] },
  split: { name: m("Photo et texte"), about: m("Une photo à côté d’un texte, avec citation possible."), fields: [title, { name: "quote", label: m("Citation"), type: "textarea", tr: true }, text, { name: "signature", label: m("Signature"), tr: true }, { name: "signature_role", label: m("Fonction"), tr: true }, image, position, { name: "side", label: m("Côté de la photo"), type: "select", options: { start: m("Avant le texte"), end: m("Après le texte") }, fallback: "start" }, ...button, ...button2, background] },
  stats: { name: m("Chiffres"), about: m("Des chiffres qui s’animent à l’écran."), fields: [title, text, items(m("Chiffres"), [{ name: "value", label: m("Chiffre"), tr: true, required: true }, { name: "label", label: m("Légende"), tr: true }]), background] },
  cards: { name: m("Cartes"), about: m("Des cartes avec photo, titre et lien."), fields: [title, text, items(m("Cartes"), [image, title, text, { name: "href", label: m("Lien"), type: "link" }]), background] },
  quote: { name: m("Grande citation"), about: m("Une citation en grand avec un portrait."), fields: [{ name: "quote", label: m("Citation"), type: "textarea", tr: true, required: true }, { name: "author", label: m("Auteur"), tr: true }, { name: "role", label: m("Fonction"), tr: true }, image, ...button, { ...background, fallback: "blue" }] },
  people: { name: m("Personnes"), about: m("Portraits et biographies."), fields: [title, items(m("Personnes"), [image, { name: "name", label: m("Nom"), tr: true, required: true }, { name: "role", label: m("Fonction"), tr: true }, text, { name: "quote", label: m("Citation"), type: "textarea", tr: true }, ...button])] },
  photos: { name: m("Photos"), about: m("Une rangée de photos à faire défiler."), fields: [title, text, items(m("Photos"), [{ ...image, required: true }, { name: "caption", label: m("Légende"), tr: true }]), ...button, background] },
  faq: { name: m("Questions et réponses"), about: m("Des questions qui s’ouvrent d’un clic."), fields: [title, items(m("Questions"), [{ name: "question", label: m("Question"), tr: true, required: true }, { name: "answer", label: m("Réponse"), type: "textarea", tr: true, required: true }]), background] },
  video: { name: m("Vidéo"), about: m("Une vidéo YouTube."), fields: [title, text, { name: "youtube", label: m("Vidéo YouTube"), type: "youtube", required: true, hint: m("Collez le lien de la vidéo.") }, image, background] },
  cta: { name: m("Bandeau d’appel"), about: m("Une phrase forte et un bouton."), fields: [title, text, ...button, { ...background, fallback: "brick" }] },
  marquee: { name: m("Bandeau des départements"), about: m("Les noms des départements qui défilent."), needs: ["departments"], fields: [title, text, ...button, background] },
  week: { name: m("Semaine de prière"), about: m("Le programme hebdomadaire, heure par heure."), needs: ["programs"], fields: [title, text] },
  events: { name: m("Événements à venir"), about: m("Masqué s’il n’y a aucun événement."), needs: ["events"], fields: [title, text] },
  featured_sermon: { name: m("Sermon de la semaine"), about: m("Le sermon mis en avant."), needs: ["sermons"], fields: [title, text, ...button] },
  sermon_carousel: { name: m("Derniers sermons"), about: m("Les sermons récents à faire défiler."), needs: ["sermons"], fields: [title, text, ...button, background] },
  sermon_library: { name: m("Tous les sermons"), about: m("La liste complète avec recherche."), needs: ["sermons"], fields: [title, text] },
  latest_posts: { name: m("Derniers articles"), about: m("Les articles récents à faire défiler."), needs: ["posts"], fields: [title, text, ...button, background] },
  blog_list: { name: m("Tous les articles"), about: m("La liste complète avec recherche."), needs: ["posts"], fields: [title, text] },
  centres_map: { name: m("Carte des centres"), about: m("Carte, recherche et itinéraires."), needs: ["centres"], fields: [title, text] },
  departments_grid: { name: m("Tous les départements"), about: m("Les départements classés par domaine."), needs: ["departments"], fields: [title, text] },
  gallery: { name: m("Galerie complète"), about: m("Toutes les photos avec filtres."), needs: ["gallery_items"], fields: [title, text] },
  gallery_strip: { name: m("Aperçu de la galerie"), about: m("Les photos récentes à faire défiler."), needs: ["gallery_items"], fields: [title, text, ...button, background] },
  form: { name: m("Formulaire"), about: m("Contact, prière, nouveaux venus ou dons."), needs: ["centres"], fields: [title, { name: "kind", label: m("Formulaire"), type: "select", options: { contact: m("Contact"), prayer: m("Demande de prière"), join: m("Nous rejoindre"), donation: m("Intention de don") }, fallback: "contact" }, { name: "body", label: m("Texte à côté du formulaire"), type: "rich", tr: true }, { name: "note", label: m("Encadré"), type: "textarea", tr: true }] },
  contact_info: { name: m("Coordonnées et plan"), about: m("Adresse, téléphones et carte. Modifiables dans les réglages."), fields: [title, text] },
};

