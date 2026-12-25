import Link from "next/link";
import { LatestPosts, UpcomingEvents } from "@/components/blog";
import { YouTube } from "@/components/icons";
import { NextProgram, WeekClock } from "@/components/schedule";
import { FeaturedSermon } from "@/components/sermons";
import { Heading, Photo } from "@/components/ui";
import { getCollection, getSettings } from "@/lib/data";

export default async function Home() {
  const [s, programs, sermons, posts, events, departments] = await Promise.all([
    getSettings(), getCollection("programs"), getCollection("sermons"), getCollection("posts"), getCollection("events"), getCollection("departments"),
  ]);
  const stats = [[s.stat_nations, "nations CMCI"], [s.stat_membres, "membres dans le monde"], [s.stat_provinces, "provinces au Cameroun"], [s.stat_centres, "centres locaux"], [s.stat_localites, "localités couvertes"], [s.stat_rayon, "de rayon d’action"]];
  return (
    <>
      <section className="relative isolate overflow-hidden bg-night text-white">
        <Photo src="/images/hero-assemblee.webp" alt="" priority sizes="100vw" className="absolute inset-0 -z-20 h-full w-full object-[40%_60%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/35 to-transparent" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night/85 via-night/45 to-transparent" />
        <div className="wrap flex min-h-[calc(100svh-4.5rem)] flex-col justify-end pb-8 pt-28">
          <h1 className="rise max-w-4xl text-[2.6rem] font-extrabold leading-[1] text-white sm:text-6xl lg:text-7xl">Une maison de prière pour toutes les nations</h1>
          <p className="rise mt-6 max-w-2xl text-lg leading-relaxed text-white/90 [animation-delay:120ms] sm:text-xl">Église du Quartier Général de la CMCI, à Bertoua. Au cœur de la Région de l’Est, le siège national d’un mouvement qui sert le Royaume dans {s.stat_nations} nations.</p>
          <div className="rise mt-8 flex flex-wrap gap-3 [animation-delay:240ms]">
            <Link href="/nous-rejoindre/" className="btn-brick">Nous rejoindre</Link>
            <a href={s.youtube} target="_blank" rel="noopener noreferrer" className="btn-glass"><YouTube />Culte en direct</a>
          </div>
          <div className="rise mt-10 [animation-delay:360ms]"><NextProgram initial={programs} /></div>
        </div>
      </section>

      <section className="wrap py-20 sm:py-28">
        <Heading title="Un mouvement, un héritage" />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-3">
          {stats.map(([v, l]) => (
            <div key={l} className="flex flex-col-reverse justify-end border-l-4 border-brick pl-5">
              <dt className="mt-1 text-base sm:text-lg">{l}</dt>
              <dd className="font-display text-4xl font-bold tracking-tight text-ink sm:text-6xl">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-paper">
        <div className="wrap grid items-center gap-10 py-20 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <Photo src="/images/pasteur-tawet.webp" alt="Pasteur Alphonse Tawet" className="aspect-[4/5] w-full rounded-2xl object-top" />
          <div>
            <h2 className="h2">Le mot du Pasteur Résident</h2>
            <blockquote className="mt-6 font-display text-2xl font-medium leading-snug text-ink sm:text-3xl">« Que vous nous découvriez ou nous rejoigniez, vous êtes ici en famille. »</blockquote>
            <p className="mt-6 text-lg leading-relaxed">Bienvenue dans l’Église du Quartier Général. Nous sommes plus qu’une église locale : nous sommes la maison-mère d’une province spirituelle qui rayonne de Bertoua sur plus de 50 centres et 100 localités.</p>
            <p className="mt-6 text-ink"><strong>Pasteur Alphonse Tawet</strong><br />Pasteur Résident, CMCI QG Bertoua</p>
            <Link href="/a-propos/#pasteur-tawet" className="btn-line mt-7">Lire la suite</Link>
          </div>
        </div>
      </section>

      <section className="wrap py-20 sm:py-28">
        <Heading title="À écouter cette semaine" action={<Link href="/sermons/" className="btn-line">Tous les sermons</Link>} />
        <FeaturedSermon initial={sermons} />
      </section>

      <section className="wrap pb-20 sm:pb-28">
        <Heading title="La semaine au QG, jour et nuit">Les nuits de prière sont le moteur de la maison. Ces programmes sont repris dans tous les centres de l’Église du QG.</Heading>
        <WeekClock initial={programs} />
      </section>

      <UpcomingEvents initial={events} />

      <section className="bg-blue text-white">
        <div className="wrap grid items-center gap-10 py-20 lg:grid-cols-[7fr_5fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-bold leading-tight text-white sm:text-5xl">« Le plus grand cadeau que Dieu puisse faire à une génération, c’est un homme de prière. »</h2>
            <p className="mt-7 text-lg leading-relaxed text-white/90"><strong className="text-white">Prof. Zacharias Tanee Fomum</strong> (1945 – 2009)<br />Fondateur de la Communauté Missionnaire Chrétienne Internationale (CMCI)</p>
            <a href="http://www.cmcionline.org" target="_blank" rel="noopener noreferrer" className="btn-glass mt-7">Découvrir son héritage</a>
          </div>
          <Photo src="/images/zt-fomum.webp" alt="Prof. Zacharias Tanee Fomum" className="aspect-square w-full rounded-2xl" />
        </div>
      </section>

      <section className="wrap grid items-center gap-10 py-20 sm:py-28 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="h2">Un centre près de chez vous</h2>
          <p className="mt-4 text-lg leading-relaxed">De Bertoua, notre rayon d’action s’étend sur plus de 100 kilomètres et plus de 100 localités à travers la Région de l’Est. Trouvez le centre le plus proche et l’itinéraire pour y aller.</p>
          <Link href="/centres/" className="btn-blue mt-7">Voir la carte des centres</Link>
        </div>
        <Link href="/mega-eglise/" className="group relative block overflow-hidden rounded-2xl text-white">
          <Photo src="/images/qg-exterieur.webp" alt="Les bâtiments du QG à Koumé" className="aspect-[4/3] w-full transition-transform duration-700 group-hover:scale-[1.03]" />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night to-transparent p-6 pt-24"><span className="block font-display text-2xl font-bold">La Mega Église de Bertoua</span><span className="mt-1 block text-white/90">Le centre principal, siège du Pasteur Résident</span></span>
        </Link>
      </section>

      <section className="bg-paper py-20 sm:py-28">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div><h2 className="h2">Servir ensemble</h2><p className="mt-4 text-lg leading-relaxed">Prier, enseigner, soigner, publier : il y a une place pour vos dons dans l’un de nos {departments.length} départements.</p><Link href="/departements/" className="btn-line mt-7">Voir les départements</Link></div>
          <ul className="grid gap-x-8 sm:grid-cols-2">{departments.map((d) => <li key={d.slug} className="border-t border-line py-4 font-medium text-ink">{d.name}{d.acronym && ` (${d.acronym})`}</li>)}</ul>
        </div>
      </section>

      <section className="wrap py-20 sm:py-28">
        <Heading title="Derniers articles" action={<Link href="/blog/" className="btn-line">Tout le blog</Link>} />
        <LatestPosts initial={posts} />
      </section>

      <section className="bg-brick text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-8 py-14">
          <div className="max-w-2xl"><h2 className="text-3xl font-bold text-white sm:text-4xl">Venez comme vous êtes. Repartez transformé.</h2><p className="mt-3 text-lg text-white/90">Vous portez un fardeau ? L’équipe d’intercession prie pour vous.</p></div>
          <Link href="/priere/" className="btn bg-white text-ink hover:bg-sky">Envoyer une demande de prière</Link>
        </div>
      </section>
    </>
  );
}
