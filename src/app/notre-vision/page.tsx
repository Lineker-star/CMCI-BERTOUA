import { PageHero, Photo } from "@/components/ui";
import { page } from "@/lib/site";
export const metadata = page("Notre vision", "L’amour sauveur de Dieu pour 250 nations d’ici 2065 : la vision et le but de la CMCI.", "/notre-vision/");
const GOALS = [["10 milliards", "de personnes atteintes par l’Évangile dans la puissance du Saint-Esprit"], ["1 milliard", "de disciples issus de 250 nations, formés à obéir à Jésus en toutes choses"], ["25 millions", "d’églises de maison d’ici l’an 2065"]];
export default function Vision() {
  return (
    <>
      <PageHero title="L’amour sauveur de Dieu pour 250 nations d’ici 2065" image="/images/priere-assemblee.webp" />
      <section className="wrap grid items-center gap-10 py-20 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="h2">Notre vision</h2>
          <p className="mt-5 font-display text-2xl font-medium leading-snug text-ink">Être comme Jésus dans son être, son faire et sa possession, afin que la terre soit remplie de la connaissance de la gloire du Seigneur, comme les eaux couvrent la mer.</p>
          <p className="mt-5 text-lg leading-relaxed">Un ministère mondial dédié à la diffusion de l’Évangile de Jésus-Christ et à la formation de disciples à travers les nations.</p>
          <a href="https://cmfinternational.org/about/vision" target="_blank" rel="noopener noreferrer" className="btn-line mt-7">En savoir plus</a>
        </div>
        <Photo src="/images/discipolat.webp" alt="Prière autour de la Bible" className="aspect-[4/3] w-full rounded-2xl" />
      </section>
      <section className="bg-night text-white">
        <div className="wrap py-20">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">Notre but</h2>
          <dl className="mt-10 grid gap-10 lg:grid-cols-3">{GOALS.map(([n, t]) => <div key={n} className="flex flex-col-reverse justify-end border-t-4 border-ember pt-5"><dt className="mt-2 text-lg leading-relaxed text-white/85">{t}</dt><dd className="font-display text-4xl font-bold sm:text-5xl">{n}</dd></div>)}</dl>
          <div className="mt-14 grid gap-8 text-lg leading-relaxed text-white/85 lg:grid-cols-2">
            <p>Prêcher l’Évangile à toute personne vivant dans notre génération, en utilisant tous les moyens de communication possibles : nos livres, nos traités, nos magazines, nos CD, nos DVD, notre radio, notre télévision et Internet, avec le plus grand sens d’urgence.</p>
            <p>Coopérer avec Dieu par le jeûne et l’intercession pour un réveil mondial qui déchire les cieux, secoue la terre et glorifie Christ dans notre génération, afin de hâter le retour imminent de notre Seigneur Jésus-Christ du ciel pour son Épouse préparée.</p>
          </div>
          <a href="https://cmfinternational.org/about/five-year-goal" target="_blank" rel="noopener noreferrer" className="btn-glass mt-10">Notre but quinquennal</a>
        </div>
      </section>
    </>
  );
}
