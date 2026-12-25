import Link from "next/link";
import { CentresExplorer } from "@/components/centres";
import { PageHero } from "@/components/ui";
import { getCollection } from "@/lib/data";
import { page } from "@/lib/site";
export const metadata = page("Nos centres", "Trouvez le centre CMCI le plus proche de vous dans la Région de l’Est du Cameroun : carte, recherche et itinéraire.", "/centres/");
export default async function Centres() {
  return (
    <>
      <PageHero title="Un centre près de chez vous" image="/images/adoration.webp" position="center 30%">Plus de 40 centres et 100 localités. Le cercle sur la carte marque les 100 km autour de Bertoua.</PageHero>
      <section className="wrap py-14"><CentresExplorer initial={await getCollection("centres")} /></section>
      <section className="bg-paper"><div className="wrap flex flex-wrap items-center justify-between gap-6 py-14"><div className="max-w-xl"><h2 className="text-2xl font-bold sm:text-3xl">Pas encore de centre dans votre localité ?</h2><p className="mt-2 text-lg">Notre vision est de couvrir chaque localité. Parlons-en ensemble.</p></div><Link href="/nous-rejoindre/?souhait=centre" className="btn-brick">Ouvrir un centre</Link></div></section>
    </>
  );
}
