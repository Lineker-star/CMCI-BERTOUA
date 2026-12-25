import Link from "next/link";
import { PageHero, Photo } from "@/components/ui";
import { page } from "@/lib/site";
export const metadata = page("À propos", "Du fondateur au Pasteur Résident : l’histoire de la CMCI et les serviteurs que Dieu utilise pour bâtir la Province Spirituelle du QG.", "/a-propos/");

const PEOPLE = [
  { id: "zt-fomum", img: "zt-fomum", name: "Prof. Zacharias Tanee Fomum", role: "Le fondateur, 1945 – 2009", quote: "Le plus grand cadeau que Dieu puisse faire à une génération, c’est un homme de prière.", link: ["https://cmfinternational.org/founder", "Lire sa biographie"],
    text: ["Né le 20 juin 1945, professeur de chimie organique à l’Université de Yaoundé, le Prof. Z.T. Fomum a fondé la Communauté Missionnaire Chrétienne Internationale le 12 mai 1975 à Yaoundé, au Cameroun.", "Auteur de plus de 150 livres sur la prière, le jeûne, la dédicace, les missions et le discipulat, il a porté une vision globale : atteindre 10 milliards de personnes et 1 milliard de disciples dans 250 nations d’ici 2065."] },
  { id: "theodore-andoseh", img: "pasteur-andoseh", name: "Pasteur Theodore Andoseh", role: "Leader mondial depuis 2009", link: ["https://cmfinternational.org/", "Visiter le site de la CMFI"],
    text: ["Successeur apostolique du Prof. Z.T. Fomum, le Pasteur Theodore Andoseh conduit aujourd’hui la CMFI / CMCI à l’échelle mondiale, avec une présence dans 155 nations."] },
  { id: "nicolas-akoa", img: "pasteur-akoa", name: "Pasteur Nicolas Akoa, « Papa Nico »", role: "Directeur du QG", quote: "Le QG n’est pas un bâtiment, c’est un appel.",
    text: ["Pilier de l’organisation administrative du QG, le Pasteur Nicolas Akoa accompagne depuis de longues années la direction logistique et institutionnelle du Quartier Général de la CMCI. Il dirige la Province Spirituelle de l’Est."] },
  { id: "pasteur-tawet", img: "pasteur-tawet", name: "Pasteur Alphonse Tawet", role: "Pasteur Résident de l’Église du QG", link: ["/contact/", "Contacter son bureau"],
    text: ["Conducteur de la Province Spirituelle du QG, responsable de plus de 40 centres et visionnaire pour plus de 100 localités, le Pasteur Alphonse Tawet est un serviteur passionné du Leader mondial dans la construction d’une église à la base solide pour la coordination de l’œuvre.", "Sa charge pastorale au QG inclut la formation des serviteurs, l’envoi des missionnaires et la construction de la Mega Église."] },
];
export default function About() {
  return (
    <>
      <PageHero title="Une vision portée par des hommes" image="/images/assemblee-debout.webp" position="center 35%">Nous sommes une communauté mondiale liée au Seigneur Jésus, appelée à porter tout l’Évangile au monde entier.</PageHero>
      <section className="wrap grid gap-8 py-20 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <h2 className="h2">Notre histoire</h2>
        <div className="space-y-5 text-lg leading-relaxed">
          <p>En mai 1975, Dieu a mis sur nos cœurs le fardeau d’apporter le message de son amour salvateur aux habitants de Yaoundé et du Cameroun. Nous avons obéi et commencé cette œuvre.</p>
          <p>Nous sommes une communauté unie au Seigneur Jésus et unie les uns aux autres, tendant la main à ceux qui ne sont pas encore unis au Seigneur Jésus-Christ. Nous vous invitons à apporter qui vous êtes et ce que vous avez, afin de vous joindre à nous pour redonner cette planète à son véritable propriétaire.</p>
          <p className="flex flex-wrap gap-3 pt-2"><Link href="/notre-vision/" className="btn-blue">Notre vision</Link><a href="https://cmfinternational.org/about" target="_blank" rel="noopener noreferrer" className="btn-line">La CMFI dans le monde</a></p>
        </div>
      </section>
      {PEOPLE.map((p, i) => (
        <section key={p.id} id={p.id} className={i % 2 ? "" : "bg-paper"}>
          <div className="wrap grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
            <Photo src={`/images/${p.img}.webp`} alt={p.name} className={`aspect-square w-full rounded-2xl object-top ${i % 2 ? "lg:order-2" : ""}`} />
            <div>
              <h2 className="h2">{p.name}</h2>
              <p className="mt-2 text-lg font-medium text-brick">{p.role}</p>
              <div className="mt-5 space-y-4 text-lg leading-relaxed">{p.text.map((t) => <p key={t}>{t}</p>)}</div>
              {p.quote && <blockquote className="mt-6 border-l-4 border-brick pl-5 font-display text-xl font-medium leading-snug text-ink">« {p.quote} »</blockquote>}
              {p.link && <a href={p.link[0]} className="btn-line mt-7" {...(p.link[0].startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{p.link[1]}</a>}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
