import Link from "next/link";
import { FeaturedSermon } from "@/components/sermons";
import { Heading, PageHero, Photo } from "@/components/ui";
import { getCollection } from "@/lib/data";
import { page } from "@/lib/site";
export const metadata = page("Vie spirituelle", "Sermons, prière et enseignement des enfants : grandir dans la foi avec l’Église du QG.", "/vie-spirituelle/");
export default async function Life() {
  return (
    <>
      <PageHero title="Grandir dans la foi" image="/images/lecture-bible.webp" position="center 30%">Des enseignements inspirés par le Saint-Esprit pour conduire les croyants à une vie de consécration et de réveil spirituel.</PageHero>
      <section className="wrap py-20"><Heading title="Le message de la semaine" action={<Link href="/sermons/" className="btn-line">Tous les sermons</Link>} /><FeaturedSermon initial={await getCollection("sermons")} /></section>
      <section className="bg-paper"><div className="wrap grid items-center gap-10 py-20 lg:grid-cols-2 lg:gap-16">
        <div><h2 className="h2">Les enfants dans les desseins éternels de Dieu</h2><p className="mt-5 text-lg leading-relaxed">Former une génération d’enfants passionnés pour Jésus-Christ. Les enfants sont un dépôt sacré pour les desseins éternels de Dieu.</p><Link href="/contact/" className="btn-line mt-7">Parler à l’équipe</Link></div>
        <Photo src="/images/galerie/culte-24.webp" alt="Les enfants rassemblés devant l’assemblée" className="aspect-[3/2] w-full rounded-2xl" />
      </div></section>
      <section className="wrap grid items-center gap-10 py-20 lg:grid-cols-2 lg:gap-16">
        <Photo src="/images/galerie/culte-37.webp" alt="Un temps de prière pendant le culte" className="aspect-[3/2] w-full rounded-2xl" />
        <div><h2 className="h2">Quelqu’un prie pour vous</h2><p className="mt-5 text-lg leading-relaxed">Confiez votre sujet à l’équipe d’intercession. Vous pouvez rester anonyme.</p><Link href="/priere/" className="btn-brick mt-7">Envoyer une demande de prière</Link></div>
      </section>
    </>
  );
}
