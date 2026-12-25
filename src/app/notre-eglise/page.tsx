import Link from "next/link";
import { PageHero, Photo } from "@/components/ui";
import { page } from "@/lib/site";
export const metadata = page("Notre église", "L’Église du Quartier Général : la Mega Église, ses centres, ses départements et sa louange.", "/notre-eglise/");
const DOORS = [
  ["/mega-eglise/", "qg-facade", "La Mega Église", "Le centre principal et le siège du Pasteur Résident."],
  ["/centres/", "adoration", "Nos centres", "Plus de 40 centres dans la Région de l’Est, sur une carte."],
  ["/departements/", "priere-table", "Nos départements", "Prière, formation, communication, service : trouvez votre place."],
];
export default function Church() {
  return (
    <>
      <PageHero title="L’Église du Quartier Général" image="/images/priere-table.webp">Plus qu’une église locale : la maison-mère d’une province spirituelle qui rayonne de Bertoua sur plus de 100 localités.</PageHero>
      <section className="wrap py-20">
        <ul className="grid gap-6 md:grid-cols-3">
          {DOORS.map(([href, img, title, text]) => (
            <li key={href}><Link href={href} className="tile group block h-full overflow-hidden hover:border-blue"><Photo src={`/images/${img}.webp`} alt="" sizes="(min-width: 768px) 33vw, 100vw" className="aspect-[4/3] w-full" /><span className="block p-6"><span className="block font-display text-2xl font-bold text-ink group-hover:text-blue">{title}</span><span className="mt-2 block text-lg">{text}</span></span></Link></li>
          ))}
        </ul>
      </section>
      <section className="bg-paper">
        <div className="wrap grid items-center gap-10 py-20 lg:grid-cols-2 lg:gap-16">
          <Photo src="/images/louange-chanteuse.webp" alt="Une chanteuse de l’équipe de louange" className="aspect-[4/3] w-full rounded-2xl" />
          <div>
            <h2 className="h2">Quand la louange s’élève, la gloire descend</h2>
            <p className="mt-5 text-lg leading-relaxed">Fondée sur les principes du Prof. Zacharias Tanee Fomum, notre louange est une arme spirituelle, un acte de foi et une invitation à la présence divine. L’équipe de louange du QG accompagne chaque culte, chaque nuit de prière et chaque conférence avec excellence et onction.</p>
            <Link href="/medias/" className="btn-line mt-7">Voir la galerie</Link>
          </div>
        </div>
      </section>
    </>
  );
}
