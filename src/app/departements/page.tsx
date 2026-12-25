import Link from "next/link";
import { PageHero } from "@/components/ui";
import { getCollection } from "@/lib/data";
import { page } from "@/lib/site";
import { CATEGORIES } from "@/lib/utils";
export const metadata = page("Nos départements", "Prière, formation, communication, œuvres de miséricorde, santé : les départements du QG de la CMCI à Bertoua.", "/departements/");
export default async function Departments() {
  const rows = await getCollection("departments");
  return (
    <>
      <PageHero title="Servir ensemble" image="/images/priere-assemblee.webp">Chaque don trouve sa place. Voici les départements qui portent l’œuvre du QG.</PageHero>
      <div className="wrap py-10">
        {Object.entries(CATEGORIES.departments).map(([key, name]) => {
          const list = rows.filter((d) => d.field === key);
          return list.length > 0 && (
            <section key={key} className="grid gap-6 border-b border-line py-12 last:border-0 lg:grid-cols-[1fr_3fr]">
              <h2 className="h2">{name}</h2>
              <ul className="grid gap-4 sm:grid-cols-2">{list.map((d) => <li key={d.slug} className="tile p-6"><h3 className="text-xl font-semibold leading-snug">{d.name}</h3>{d.acronym && <p className="mt-1 font-medium text-brick">{d.acronym}</p>}{d.description && <p className="mt-3 text-lg leading-relaxed">{d.description}</p>}</li>)}</ul>
            </section>
          );
        })}
      </div>
      <section className="bg-blue text-white"><div className="wrap flex flex-wrap items-center justify-between gap-6 py-14"><h2 className="text-3xl font-bold text-white">Envie de servir ?</h2><Link href="/nous-rejoindre/?souhait=departement" className="btn bg-white text-ink hover:bg-sky">Rejoindre un département</Link></div></section>
    </>
  );
}
