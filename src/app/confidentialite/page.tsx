import { RichText } from "@/components/ui";
import { getSettings } from "@/lib/data";
import { page } from "@/lib/site";
export const metadata = page("Confidentialité", "Comment CMCI Bertoua protège les informations que vous lui confiez.", "/confidentialite/");
export default async function Privacy() {
  const s = await getSettings();
  return (
    <section className="wrap max-w-3xl py-16"><h1 className="h1 mb-8">Confidentialité</h1>
      <RichText text={`Nous ne recueillons que ce que vous choisissez de nous envoyer : messages, demandes de prière, demandes pour nous rejoindre, intentions de don, inscription à la lettre d’information et informations de votre compte membre.

## Qui peut les lire
Seuls les administrateurs désignés par l’Église du QG. Les demandes de prière ne sont jamais publiées. Nous ne vendons ni ne louons vos données.

## Où elles sont conservées
Les données sont hébergées par Supabase, et leur accès est contrôlé compte par compte. Le site lui-même est hébergé par Hostinger.

## Services extérieurs
Les vidéos viennent de YouTube et les cartes d’OpenStreetMap. Ces services reçoivent votre adresse IP lorsque vous les affichez. Votre position, si vous la partagez sur la page des centres, reste dans votre navigateur.

## Vos droits
Vous pouvez demander à consulter, corriger ou supprimer vos données en écrivant à ${s.email}.`} />
    </section>
  );
}
