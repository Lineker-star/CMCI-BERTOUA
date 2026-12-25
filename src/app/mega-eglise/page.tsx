import Link from "next/link";
import { WeekClock } from "@/components/schedule";
import { Heading, PageHero, Photo } from "@/components/ui";
import { getCollection, getSettings } from "@/lib/data";
import { page } from "@/lib/site";
export const metadata = page("La Mega Église de Bertoua", "Le centre principal de la CMCI à Koumé, Bertoua : adresse, horaires et itinéraire pour votre visite.", "/mega-eglise/");
export default async function Mega() {
  const [programs, s] = await Promise.all([getCollection("programs"), getSettings()]);
  const pics = [["mega-eglise-chantier", "La Mega Église en construction, août 2023"], ["qg-entree", "L’entrée du QG"], ["qg-accueil", "L’accueil du QG"], ["qg-salle", "Une salle de réunion"]];
  return (
    <>
      <PageHero title="La Mega Église de Bertoua" image="/images/hero-assemblee.webp">Le siège du Pasteur Résident : un lieu de transformation et de rencontre divine, où des centaines de vies se rassemblent chaque dimanche pour adorer, prier et grandir dans la présence de Dieu.</PageHero>
      <section className="wrap grid gap-10 py-20 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div>
          <h2 className="h2">Votre visite</h2>
          <p className="mt-4 text-lg leading-relaxed">{s.address}</p>
          <p className="mt-3 text-lg leading-relaxed">Culte chaque dimanche de 8h30 à 12h. Venez comme vous êtes.</p>
          <div className="mt-6 flex flex-wrap gap-3"><a href="https://www.google.com/maps/dir/?api=1&destination=4.5786,13.6846" target="_blank" rel="noopener noreferrer" className="btn-blue">Itinéraire</a><Link href="/contact/" className="btn-line">Nous écrire</Link></div>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">{pics.map(([f, c]) => <li key={f}><Photo src={`/images/${f}.webp`} alt={c} className="aspect-[16/9] w-full rounded-xl" /><p className="mt-2">{c}</p></li>)}</ul>
      </section>
      <section className="wrap pb-20"><Heading title="Les rendez-vous de la semaine" /><WeekClock initial={programs} /></section>
    </>
  );
}
