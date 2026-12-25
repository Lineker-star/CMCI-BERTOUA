// Starting pages, sections and menus, written in French. Translations come from src/i18n/*/content.json.
import type { I18nText } from "./i18n.ts";

const f = (fr: string): I18nText => ({ fr });
const img = (n: string) => `/images/${n}.webp`;
type S = [type: string, content: Record<string, unknown>];
type P = { slug: string; title: string; description: string; image?: string; sections: S[] };
const hero = (title: string, text: string | null, image: string, more: Record<string, unknown> = {}): S => ["page_hero", { title: f(title), ...(text ? { text: f(text) } : {}), image: img(image), position: "center", ...more }];
const btn = (label: string, href: string) => ({ button: f(label), href });
const btn2 = (label: string, href: string) => ({ button2: f(label), href2: href });
const YT = "https://www.youtube.com/@CMCIBERTOUA";
const MAPS = "https://www.google.com/maps/dir/?api=1&destination=4.5786,13.6846";

const PAGES: P[] = [
  { slug: "accueil", title: "CMCI Bertoua, Église du Quartier Général", description: "Église du Quartier Général de la CMCI à Bertoua, Cameroun : cultes, nuits de prière, sermons, centres et départements de la Province Spirituelle du QG.", sections: [
    ["hero_slider", { show_next: true, items: [
      { title: f("Une maison de prière pour toutes les nations"), text: f("Au cœur de la Région de l’Est, le siège national d’un mouvement qui sert le Royaume dans 155 nations."), image: img("hero-assemblee"), position: "center", ...btn("Nous rejoindre", "/nous-rejoindre/"), ...btn2("Culte en direct", YT) },
      { title: f("Quand la louange s’élève, la gloire descend"), text: f("Chaque dimanche à 8h30, venez adorer avec nous à Koumé."), image: img("louange-chanteuse"), position: "center", ...btn("Voir les programmes", "/programmes/"), ...btn2("La galerie", "/medias/") },
      { title: f("Un centre près de chez vous"), text: f("Plus de 40 centres dans la Région de l’Est du Cameroun."), image: img("assemblee-debout"), position: "center", ...btn("Trouver mon centre", "/centres/"), ...btn2("La Mega Église", "/mega-eglise/") },
      { title: f("Quelqu’un prie pour vous"), text: f("Confiez votre sujet à l’équipe d’intercession. Vous pouvez rester anonyme."), image: img("priere-assemblee"), position: "center", ...btn("Demander la prière", "/priere/"), ...btn2("Écouter un sermon", "/sermons/") },
    ] }],
    ["stats", { title: f("Un mouvement, un héritage"), background: "white", items: [["155", "nations CMCI"], ["6M+", "membres dans le monde"], ["22", "provinces au Cameroun"], ["40+", "centres locaux"], ["100+", "localités couvertes"], ["100 km", "de rayon d’action"]].map(([v, l]) => ({ value: f(v), label: f(l) })) }],
    ["split", { title: f("Le mot du Pasteur Résident"), quote: f("Que vous nous découvriez ou nous rejoigniez, vous êtes ici en famille."), text: f("Bienvenue dans l’Église du Quartier Général. Nous sommes plus qu’une église locale : nous sommes la maison-mère d’une province spirituelle qui rayonne de Bertoua sur plus de 50 centres et 100 localités."), signature: f("Pasteur Alphonse Tawet"), signature_role: f("Pasteur Résident, CMCI QG Bertoua"), image: img("pasteur-tawet"), position: "top", side: "start", background: "soft", ...btn("Lire la suite", "/a-propos/#personne-4") }],
    ["featured_sermon", { title: f("À écouter cette semaine"), ...btn("Tous les sermons", "/sermons/") }],
    ["week", { title: f("La semaine au QG, jour et nuit"), text: f("Les nuits de prière sont le moteur de la maison. Ces programmes sont repris dans tous les centres de l’Église du QG.") }],
    ["events", { title: f("Événements à venir") }],
    ["quote", { quote: f("Le plus grand cadeau que Dieu puisse faire à une génération, c’est un homme de prière."), author: f("Prof. Zacharias Tanee Fomum (1945 – 2009)"), role: f("Fondateur de la Communauté Missionnaire Chrétienne Internationale (CMCI)"), image: img("zt-fomum"), background: "blue", ...btn("Découvrir son héritage", "http://www.cmcionline.org") }],
    ["cards", { title: f("Faites le premier pas"), text: f("Quel que soit votre chemin, il y a une porte ouverte pour vous."), background: "white", items: [
      { image: img("qg-exterieur"), title: f("La Mega Église"), text: f("Le centre principal et le siège du Pasteur Résident."), href: "/mega-eglise/" },
      { image: img("galerie/culte-24"), title: f("Les enfants"), text: f("Former une génération passionnée pour Jésus-Christ."), href: "/vie-spirituelle/" },
      { image: img("galerie/culte-37"), title: f("La prière"), text: f("Confiez-nous votre sujet, en toute confidentialité."), href: "/priere/" },
    ] }],
    ["marquee", { title: f("Servir ensemble"), text: f("Prier, enseigner, soigner, publier : il y a une place pour vos dons."), background: "night", ...btn("Voir les départements", "/departements/") }],
    ["gallery_strip", { title: f("La vie du QG en images"), background: "white", ...btn("Voir la galerie", "/medias/") }],
    ["latest_posts", { title: f("Derniers articles"), background: "soft", ...btn("Tout le blog", "/blog/") }],
    ["cta", { title: f("Venez comme vous êtes. Repartez transformé."), text: f("Vous portez un fardeau ? L’équipe d’intercession prie pour vous."), background: "brick", ...btn("Envoyer une demande de prière", "/priere/") }],
  ] },
  { slug: "a-propos", title: "À propos", description: "Du fondateur au Pasteur Résident : l’histoire de la CMCI et les serviteurs que Dieu utilise pour bâtir la Province Spirituelle du QG.", sections: [
    hero("Une vision portée par des hommes", "Nous sommes une communauté mondiale liée au Seigneur Jésus, appelée à porter tout l’Évangile au monde entier.", "assemblee-debout"),
    ["text", { title: f("Notre histoire"), layout: "side", background: "white", body: f("En mai 1975, Dieu a mis sur nos cœurs le fardeau d’apporter le message de son amour salvateur aux habitants de Yaoundé et du Cameroun. Nous avons obéi et commencé cette œuvre.\n\nNous sommes une communauté unie au Seigneur Jésus et unie les uns aux autres, tendant la main à ceux qui ne sont pas encore unis au Seigneur Jésus-Christ. Nous vous invitons à apporter qui vous êtes et ce que vous avez, afin de vous joindre à nous pour redonner cette planète à son véritable propriétaire."), ...btn("Notre vision", "/notre-vision/"), ...btn2("La CMFI dans le monde", "https://cmfinternational.org/about") }],
    ["people", { title: f("Les serviteurs"), items: [
      { image: img("zt-fomum"), name: f("Prof. Zacharias Tanee Fomum"), role: f("Le fondateur, 1945 – 2009"), text: f("Né le 20 juin 1945, professeur de chimie organique à l’Université de Yaoundé, le Prof. Z.T. Fomum a fondé la Communauté Missionnaire Chrétienne Internationale le 12 mai 1975 à Yaoundé, au Cameroun.\n\nAuteur de plus de 150 livres sur la prière, le jeûne, la dédicace, les missions et le discipulat, il a porté une vision globale : atteindre 10 milliards de personnes et 1 milliard de disciples dans 250 nations d’ici 2065."), quote: f("Le plus grand cadeau que Dieu puisse faire à une génération, c’est un homme de prière."), ...btn("Lire sa biographie", "https://cmfinternational.org/founder") },
      { image: img("pasteur-andoseh"), name: f("Pasteur Theodore Andoseh"), role: f("Leader mondial depuis 2009"), text: f("Successeur apostolique du Prof. Z.T. Fomum, le Pasteur Theodore Andoseh conduit aujourd’hui la CMFI / CMCI à l’échelle mondiale, avec une présence dans 155 nations."), ...btn("Visiter le site de la CMFI", "https://cmfinternational.org/") },
      { image: img("pasteur-akoa"), name: f("Pasteur Nicolas Akoa, « Papa Nico »"), role: f("Directeur du QG"), text: f("Pilier de l’organisation administrative du QG, le Pasteur Nicolas Akoa accompagne depuis de longues années la direction logistique et institutionnelle du Quartier Général de la CMCI. Il dirige la Province Spirituelle de l’Est."), quote: f("Le QG n’est pas un bâtiment, c’est un appel.") },
      { image: img("pasteur-tawet"), name: f("Pasteur Alphonse Tawet"), role: f("Pasteur Résident de l’Église du QG"), text: f("Conducteur de la Province Spirituelle du QG, responsable de plus de 40 centres et visionnaire pour plus de 100 localités, le Pasteur Alphonse Tawet est un serviteur passionné du Leader mondial dans la construction d’une église à la base solide pour la coordination de l’œuvre.\n\nSa charge pastorale au QG inclut la formation des serviteurs, l’envoi des missionnaires et la construction de la Mega Église."), ...btn("Contacter son bureau", "/contact/") },
    ] }],
  ] },
  { slug: "notre-vision", title: "Notre vision", description: "L’amour sauveur de Dieu pour 250 nations d’ici 2065 : la vision et le but de la CMCI.", sections: [
    hero("L’amour sauveur de Dieu pour 250 nations d’ici 2065", null, "priere-assemblee"),
    ["split", { title: f("Notre vision"), quote: f("Être comme Jésus dans son être, son faire et sa possession, afin que la terre soit remplie de la connaissance de la gloire du Seigneur, comme les eaux couvrent la mer."), text: f("Un ministère mondial dédié à la diffusion de l’Évangile de Jésus-Christ et à la formation de disciples à travers les nations."), image: img("discipolat"), position: "center", side: "end", background: "white", ...btn("En savoir plus", "https://cmfinternational.org/about/vision") }],
    ["stats", { title: f("Notre but"), background: "night", items: [["10 milliards", "de personnes atteintes par l’Évangile dans la puissance du Saint-Esprit"], ["1 milliard", "de disciples issus de 250 nations, formés à obéir à Jésus en toutes choses"], ["25 millions", "d’églises de maison d’ici l’an 2065"]].map(([v, l]) => ({ value: f(v), label: f(l) })) }],
    ["text", { title: f("Prêcher, coopérer, hâter"), layout: "side", background: "white", body: f("Prêcher l’Évangile à toute personne vivant dans notre génération, en utilisant tous les moyens de communication possibles : nos livres, nos traités, nos magazines, nos CD, nos DVD, notre radio, notre télévision et Internet, avec le plus grand sens d’urgence.\n\nCoopérer avec Dieu par le jeûne et l’intercession pour un réveil mondial qui déchire les cieux, secoue la terre et glorifie Christ dans notre génération, afin de hâter le retour imminent de notre Seigneur Jésus-Christ du ciel pour son Épouse préparée."), ...btn("Notre but quinquennal", "https://cmfinternational.org/about/five-year-goal") }],
  ] },
  { slug: "notre-eglise", title: "Notre église", description: "L’Église du Quartier Général : la Mega Église, ses centres, ses départements et sa louange.", sections: [
    hero("L’Église du Quartier Général", "Plus qu’une église locale : la maison-mère d’une province spirituelle qui rayonne de Bertoua sur plus de 100 localités.", "priere-table"),
    ["cards", { background: "white", items: [
      { image: img("qg-facade"), title: f("La Mega Église"), text: f("Le centre principal et le siège du Pasteur Résident."), href: "/mega-eglise/" },
      { image: img("adoration"), title: f("Nos centres"), text: f("Plus de 40 centres dans la Région de l’Est, sur une carte."), href: "/centres/" },
      { image: img("priere-table"), title: f("Nos départements"), text: f("Prière, formation, communication, service : trouvez votre place."), href: "/departements/" },
    ] }],
    ["split", { title: f("Quand la louange s’élève, la gloire descend"), text: f("Fondée sur les principes du Prof. Zacharias Tanee Fomum, notre louange est une arme spirituelle, un acte de foi et une invitation à la présence divine. L’équipe de louange du QG accompagne chaque culte, chaque nuit de prière et chaque conférence avec excellence et onction."), image: img("louange-chanteuse"), position: "center", side: "start", background: "soft", ...btn("Voir la galerie", "/medias/") }],
  ] },
  { slug: "mega-eglise", title: "La Mega Église de Bertoua", description: "Le centre principal de la CMCI à Koumé, Bertoua : adresse, horaires et itinéraire pour votre visite.", sections: [
    hero("La Mega Église de Bertoua", "Le siège du Pasteur Résident : un lieu de transformation et de rencontre divine, où des centaines de vies se rassemblent chaque dimanche pour adorer, prier et grandir dans la présence de Dieu.", "hero-assemblee"),
    ["text", { title: f("Votre visite"), layout: "side", background: "white", body: f("Avenue Z.T. Fomum, B.P. 385, Koumé, Bertoua, Cameroun.\n\nCulte chaque dimanche de 8h30 à 12h. Venez comme vous êtes."), ...btn("Itinéraire", MAPS), ...btn2("Nous écrire", "/contact/") }],
    ["photos", { title: f("Découvrir les lieux"), background: "soft", items: [["mega-eglise-chantier", "La Mega Église en construction, août 2023"], ["qg-exterieur", "Les bâtiments du QG, septembre 2023"], ["qg-entree", "L’entrée du QG"], ["qg-accueil", "L’accueil du QG"], ["qg-salle", "Une salle de réunion du QG"]].map(([i, c]) => ({ image: img(i), caption: f(c) })) }],
    ["week", { title: f("Les rendez-vous de la semaine") }],
  ] },
  { slug: "centres", title: "Nos centres", description: "Trouvez le centre CMCI le plus proche de vous dans la Région de l’Est du Cameroun : carte, recherche et itinéraire.", sections: [
    hero("Un centre près de chez vous", "Plus de 40 centres et 100 localités. Le cercle sur la carte marque les 100 km autour de Bertoua.", "adoration"),
    ["centres_map", {}],
    ["cta", { title: f("Pas encore de centre dans votre localité ?"), text: f("Notre vision est de couvrir chaque localité. Parlons-en ensemble."), background: "blue", ...btn("Ouvrir un centre", "/nous-rejoindre/?souhait=centre") }],
  ] },
  { slug: "departements", title: "Nos départements", description: "Prière, formation, communication, œuvres de miséricorde, santé : les départements du QG de la CMCI à Bertoua.", sections: [
    hero("Servir ensemble", "Chaque don trouve sa place. Voici les départements qui portent l’œuvre du QG.", "priere-assemblee"),
    ["departments_grid", {}],
    ["cta", { title: f("Envie de servir ?"), background: "blue", ...btn("Rejoindre un département", "/nous-rejoindre/?souhait=departement") }],
  ] },
  { slug: "programmes", title: "Programmes", description: "Cultes, enseignements et nuits de prière : le programme hebdomadaire de l’Église du QG, CMCI Bertoua.", sections: [
    hero("Vivre avec le QG", null, "assemblee-debout", { show_next: true }),
    ["week", { title: f("Notre programme hebdomadaire"), text: f("Heure de Bertoua. Ces programmes sont repris dans tous les centres de l’Église du QG.") }],
    ["events", { title: f("Événements à venir") }],
  ] },
  { slug: "vie-spirituelle", title: "Vie spirituelle", description: "Sermons, prière et enseignement des enfants : grandir dans la foi avec l’Église du QG.", sections: [
    hero("Grandir dans la foi", "Des enseignements inspirés par le Saint-Esprit pour conduire les croyants à une vie de consécration et de réveil spirituel.", "lecture-bible"),
    ["featured_sermon", { title: f("Le message de la semaine"), ...btn("Tous les sermons", "/sermons/") }],
    ["sermon_carousel", { title: f("Derniers sermons"), background: "white" }],
    ["split", { title: f("Les enfants dans les desseins éternels de Dieu"), text: f("Former une génération d’enfants passionnés pour Jésus-Christ. Les enfants sont un dépôt sacré pour les desseins éternels de Dieu."), image: img("galerie/culte-24"), position: "center", side: "end", background: "soft", ...btn("Parler à l’équipe", "/contact/") }],
    ["split", { title: f("Quelqu’un prie pour vous"), text: f("Confiez votre sujet à l’équipe d’intercession. Vous pouvez rester anonyme."), image: img("galerie/culte-37"), position: "center", side: "start", background: "white", ...btn("Envoyer une demande de prière", "/priere/") }],
  ] },
  { slug: "sermons", title: "Sermons et messages", description: "La vidéothèque pastorale du QG : cultes, enseignements, nuits de prière et louange.", sections: [hero("Sermons et messages", "Retrouvez les messages prêchés au QG, par orateur ou par thème.", "bible-ouverte"), ["sermon_library", {}]] },
  { slug: "medias", title: "Galerie", description: "La vie de l’Église du QG en images : cultes du dimanche, louange, conférences et archives.", sections: [hero("La vie du QG en images", null, "galerie/culte-44", { position: "top" }), ["gallery", {}]] },
  { slug: "blog", title: "Blog et actualités", description: "Enseignements, témoignages et nouvelles de l’Église du QG, CMCI Bertoua.", sections: [hero("Blog et actualités", "Enseignements, témoignages et nouvelles de la Province Spirituelle du QG.", "lecture-bible"), ["blog_list", {}]] },
  { slug: "contact", title: "Contact", description: "Écrivez au bureau du QG de la CMCI à Bertoua, appelez-nous ou venez nous voir à Koumé.", sections: [
    hero("Parlons ensemble", "De Bertoua pour les nations : votre place est ici.", "qg-exterieur"),
    ["form", { kind: "contact", title: f("Écrivez-nous"), body: f("Une question, un témoignage, une visite à préparer ? Choisissez le bon destinataire et votre message lui sera transmis.") }],
    ["contact_info", { title: f("Bureau du QG"), text: f("Du lundi au dimanche, à toute heure.") }],
  ] },
  { slug: "nous-rejoindre", title: "Nous rejoindre", description: "Première visite, baptême, service : faites le premier pas avec l’Église du QG, CMCI Bertoua.", sections: [
    hero("Votre place est ici", null, "galerie/culte-36", { show_next: true }),
    ["form", { kind: "join", title: f("Faites le premier pas"), body: f("Venez comme vous êtes. Dites-nous simplement ce que vous cherchez.\n\nLe plus simple est de venir au culte, le dimanche de 8h30 à 12h à Koumé, ou dans le centre le plus proche de chez vous."), note: f("Créez votre espace membre pour suivre vos demandes et vos dons.") }],
    ["faq", { title: f("Avant votre première visite"), background: "soft", items: [
      { question: f("À quelle heure est le culte ?"), answer: f("Chaque dimanche de 8h30 à 12h, à Koumé.") },
      { question: f("Y a-t-il un centre plus près de chez moi ?"), answer: f("Sans doute : la page Nos centres affiche la carte et l’itinéraire de chaque centre.") },
      { question: f("Puis-je suivre le culte à distance ?"), answer: f("Oui, sur la chaîne YouTube de CMCI Bertoua.") },
    ] }],
  ] },
  { slug: "priere", title: "Demande de prière", description: "Confiez votre sujet à l’équipe d’intercession de l’Église du QG. Vous pouvez rester anonyme.", sections: [
    hero("Nous prions avec vous", "Confiez votre sujet à l’équipe d’intercession.", "galerie/culte-29"),
    ["form", { kind: "prayer", title: f("Votre demande est confidentielle"), body: f("Seuls les responsables désignés peuvent la lire. Elle n’est jamais publiée. Le nom et le contact sont facultatifs.\n\nPour prier avec nous sur place, rejoignez la nuit de prière de la vision, chaque mercredi à 22h."), note: f("La prière accompagne les soins, elle ne les remplace pas. En cas d’urgence médicale, rendez-vous d’abord à l’hôpital le plus proche.") }],
  ] },
  { slug: "dons", title: "Soutenir l’œuvre", description: "Dîmes, offrandes, missions et construction de la Mega Église : soutenez l’œuvre du QG.", sections: [
    hero("Soutenir l’œuvre", "Missions, œuvres de miséricorde, construction de la Mega Église : chaque don fait avancer la mission.", "mega-eglise-chantier"),
    ["form", { kind: "donation", title: f("Comment ça se passe"), body: f("Ce formulaire enregistre votre intention de don. Aucun paiement n’est prélevé en ligne.\n\nUne fois votre versement reçu, le bureau le confirme. Avec un compte membre, vous retrouvez l’historique de vos dons."), note: f("Ne donnez jamais à un numéro reçu par message sans l’avoir vérifié auprès du bureau du QG.") }],
  ] },
  { slug: "confidentialite", title: "Confidentialité", description: "Comment CMCI Bertoua protège les informations que vous lui confiez.", sections: [
    hero("Confidentialité", "Comment CMCI Bertoua protège les informations que vous lui confiez.", "qg-salle"),
    ["text", { layout: "column", background: "white", body: f("Nous ne recueillons que ce que vous choisissez de nous envoyer : messages, demandes de prière, demandes pour nous rejoindre, intentions de don, inscription à la lettre d’information et informations de votre compte membre.\n\n## Qui peut les lire\n\nSeuls les administrateurs désignés par l’Église du QG. Les demandes de prière ne sont jamais publiées. Nous ne vendons ni ne louons vos données.\n\n## Où elles sont conservées\n\nLes données sont hébergées par Supabase, et leur accès est contrôlé compte par compte. Le site lui-même est hébergé par Hostinger.\n\n## Services extérieurs\n\nLes vidéos viennent de YouTube et les cartes d’OpenStreetMap. Ces services reçoivent votre adresse IP lorsque vous les affichez. Votre position, si vous la partagez sur la page des centres, reste dans votre navigateur.\n\n## Vos droits\n\nVous pouvez demander à consulter, corriger ou supprimer vos données en écrivant au bureau du QG.") }],
  ] },
];

export const HOME = "accueil";
export const seedPages = PAGES.map((p, i) => ({ slug: p.slug, title: f(p.title), description: f(p.description), image_url: p.image ?? null, sort_order: i + 1, is_system: true }));
export const seedSections = PAGES.flatMap((p) => p.sections.map(([type, content], i) => ({ slug: `${p.slug}-${i + 1}`, page: p.slug, type, content, sort_order: i + 1 })));

type N = [slug: string, label: string, href: string, children?: [string, string, string][]];
const HEADER: N[] = [
  ["nav-accueil", "Accueil", "/"],
  ["nav-a-propos", "À propos", "/a-propos/", [["nav-histoire", "Histoire et serviteurs", "/a-propos/"], ["nav-vision", "Notre vision", "/notre-vision/"]]],
  ["nav-eglise", "Notre église", "/notre-eglise/", [["nav-qg", "L’Église du QG", "/notre-eglise/"], ["nav-mega", "La Mega Église", "/mega-eglise/"], ["nav-centres", "Nos centres", "/centres/"], ["nav-departements", "Départements", "/departements/"]]],
  ["nav-vie", "Vie spirituelle", "/vie-spirituelle/", [["nav-foi", "Grandir dans la foi", "/vie-spirituelle/"], ["nav-sermons", "Sermons et messages", "/sermons/"], ["nav-priere", "Demande de prière", "/priere/"], ["nav-dons", "Soutenir l’œuvre", "/dons/"]]],
  ["nav-programmes", "Programmes", "/programmes/"], ["nav-medias", "Médias", "/medias/"], ["nav-blog", "Blog", "/blog/"], ["nav-contact", "Contact", "/contact/"],
];
const FOOT: ["footer_1" | "footer_2", string, string][] = [
  ["footer_1", "À propos", "/a-propos/"], ["footer_1", "Notre vision", "/notre-vision/"], ["footer_1", "Notre église", "/notre-eglise/"], ["footer_1", "Nos centres", "/centres/"], ["footer_1", "Départements", "/departements/"],
  ["footer_2", "Programmes", "/programmes/"], ["footer_2", "Sermons et messages", "/sermons/"], ["footer_2", "Galerie", "/medias/"], ["footer_2", "Blog", "/blog/"], ["footer_2", "Demande de prière", "/priere/"], ["footer_2", "Soutenir l’œuvre", "/dons/"],
];
const nav = (slug: string, location: "header" | "footer_1" | "footer_2", parent: string | null, label: string, href: string, sort_order: number) => ({ slug, location, parent, label: f(label), href, sort_order });
export const seedNav = [
  ...HEADER.flatMap(([slug, label, href, kids], i) => [nav(slug, "header", null, label, href, i + 1), ...(kids ?? []).map(([s, l, h], j) => nav(s, "header", slug, l, h, j + 1))]),
  ...FOOT.map(([loc, l, h], i) => nav(`pied-${i + 1}`, loc, null, l, h, i + 1)),
];
/** Addresses used by the application itself. */
export const RESERVED = ["recherche", "connexion", "espace", "page", "admin", "images"];
