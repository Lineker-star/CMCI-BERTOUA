import { Gallery } from "@/components/gallery";
import { PageHero } from "@/components/ui";
import { getCollection } from "@/lib/data";
import { page } from "@/lib/site";
export const metadata = page("Galerie", "La vie de l’Église du QG en images : cultes du dimanche, louange, conférences et archives.", "/medias/");
export default async function Medias() {
  return (<><PageHero title="La vie du QG en images" image="/images/galerie/culte-44.webp" position="center 30%" /><section className="wrap py-14"><Gallery initial={await getCollection("gallery_items")} /></section></>);
}
