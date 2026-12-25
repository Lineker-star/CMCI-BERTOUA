import Link from "next/link";
import { JoinForm } from "@/components/join-form";
import { NextProgram } from "@/components/schedule";
import { PageHero } from "@/components/ui";
import { getCollection } from "@/lib/data";
import { page } from "@/lib/site";
export const metadata = page("Nous rejoindre", "Première visite, baptême, service : faites le premier pas avec l’Église du QG, CMCI Bertoua.", "/nous-rejoindre/");
export default async function Join() {
  const [centres, programs] = await Promise.all([getCollection("centres"), getCollection("programs")]);
  return (
    <>
      <PageHero title="Votre place est ici" image="/images/galerie/culte-36.webp" position="center 30%"><NextProgram initial={programs} /></PageHero>
      <section className="wrap grid gap-10 py-16 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <div className="space-y-5 text-lg leading-relaxed">
          <h2 className="h2">Faites le premier pas</h2>
          <p>Venez comme vous êtes. Dites-nous simplement ce que vous cherchez, et quelqu’un vous répondra personnellement.</p>
          <p>Le plus simple est de venir au culte, le dimanche de 8h30 à 12h à Koumé, ou dans <Link className="link" href="/centres/">le centre le plus proche de chez vous</Link>.</p>
          <p>Vous voulez suivre vos demandes et vos dons ? <Link className="link" href="/connexion/">Créez votre espace membre</Link>.</p>
        </div>
        <JoinForm centres={centres.map((c) => c.name).sort((a, b) => a.localeCompare(b, "fr"))} />
      </section>
    </>
  );
}
