import { SiteSearch, type Hit } from "@/components/search";
import { getCollection } from "@/lib/data";
import { DAYS, hour } from "@/lib/schedule";
import { label } from "@/lib/utils";
export const metadata = { title: "Recherche", robots: { index: false } };
const PAGES: [string, string, string][] = [
  ["À propos", "Histoire, fondateur, Zacharias Tanee Fomum, Theodore Andoseh, Nicolas Akoa, Alphonse Tawet", "/a-propos/"], ["Notre vision", "Vision, but, 250 nations, 2065, disciples", "/notre-vision/"], ["La Mega Église", "Koumé, visite, adresse, itinéraire", "/mega-eglise/"],
  ["Contact", "Téléphone, e-mail, WhatsApp, bureau du QG", "/contact/"], ["Nous rejoindre", "Première visite, baptême, membre, servir", "/nous-rejoindre/"], ["Demande de prière", "Intercession, prier", "/priere/"], ["Soutenir l’œuvre", "Don, dîme, offrande", "/dons/"], ["Galerie", "Photos, images, médias", "/medias/"],
];
export default async function Search() {
  const [posts, sermons, centres, programs, departments] = await Promise.all([getCollection("posts"), getCollection("sermons"), getCollection("centres"), getCollection("programs"), getCollection("departments")]);
  const index: Hit[] = [
    ...PAGES.map(([title, text, href]) => ({ kind: "Page", title, text, href })),
    ...posts.map((p) => ({ kind: "Article", title: p.title, text: p.excerpt ?? "", href: `/blog/${p.slug}/` })),
    ...sermons.map((s) => ({ kind: "Sermon", title: s.title, text: `${s.speaker}, ${label("sermons", s.category)}. ${s.summary ?? ""}`, href: "/sermons/" })),
    ...programs.map((p) => ({ kind: "Programme", title: p.title, text: `${DAYS[p.day_of_week]}, ${hour(p.start_time)} à ${hour(p.end_time)}, ${p.location}`, href: "/programmes/" })),
    ...centres.map((c) => ({ kind: "Centre", title: c.name, text: `${c.address ?? ""}, ${c.locality}`, href: "/centres/" })),
    ...departments.map((d) => ({ kind: "Département", title: d.name, text: `${d.acronym ?? ""} ${d.description ?? ""}`.trim(), href: "/departements/" })),
  ];
  return <section className="wrap min-h-[60vh] py-16"><h1 className="h1 mb-8 text-center">Recherche</h1><SiteSearch index={index} /></section>;
}
