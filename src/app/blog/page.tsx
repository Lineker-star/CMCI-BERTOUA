import { BlogList } from "@/components/blog";
import { PageHero } from "@/components/ui";
import { getCollection } from "@/lib/data";
import { page } from "@/lib/site";
export const metadata = page("Blog et actualités", "Enseignements, témoignages et nouvelles de l’Église du QG, CMCI Bertoua.", "/blog/");
export default async function Blog() {
  return (<><PageHero title="Blog et actualités" image="/images/lecture-bible.webp" position="center 30%">Enseignements, témoignages et nouvelles de la Province Spirituelle du QG.</PageHero><section className="wrap py-14"><BlogList initial={await getCollection("posts")} /></section></>);
}
