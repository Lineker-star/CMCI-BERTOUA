import { UpcomingEvents } from "@/components/blog";
import { NextProgram, WeekClock } from "@/components/schedule";
import { Heading, PageHero } from "@/components/ui";
import { getCollection } from "@/lib/data";
import { page } from "@/lib/site";
export const metadata = page("Programmes", "Cultes, enseignements et nuits de prière : le programme hebdomadaire de l’Église du QG, CMCI Bertoua.", "/programmes/");
export default async function Programs() {
  const [programs, events] = await Promise.all([getCollection("programs"), getCollection("events")]);
  return (
    <>
      <PageHero title="Vivre avec le QG" image="/images/assemblee-debout.webp" position="center 35%"><NextProgram initial={programs} /></PageHero>
      <section className="wrap py-20"><Heading title="Notre programme hebdomadaire">Heure de Bertoua. Ces programmes sont repris dans tous les centres de l’Église du QG.</Heading><WeekClock initial={programs} /></section>
      <UpcomingEvents initial={events} />
    </>
  );
}
