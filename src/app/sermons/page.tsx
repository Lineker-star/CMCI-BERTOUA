import { SermonLibrary } from "@/components/sermons";
import { PageHero } from "@/components/ui";
import { getCollection } from "@/lib/data";
import { page } from "@/lib/site";
export const metadata = page("Sermons et messages", "La vidéothèque pastorale du QG : cultes, enseignements, nuits de prière et louange.", "/sermons/");
export default async function Sermons() {
  return (<><PageHero title="Sermons et messages" image="/images/bible-ouverte.webp">Retrouvez les messages prêchés au QG, par orateur ou par thème.</PageHero><section className="wrap py-14"><SermonLibrary initial={await getCollection("sermons")} /></section></>);
}
