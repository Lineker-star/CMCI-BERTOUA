import { PublicForm } from "@/components/forms";
import { PageHero } from "@/components/ui";
import { page } from "@/lib/site";
export const metadata = page("Demande de prière", "Confiez votre sujet à l’équipe d’intercession de l’Église du QG. Vous pouvez rester anonyme.", "/priere/");
export default function Prayer() {
  return (
    <>
      <PageHero title="Nous prions avec vous" image="/images/galerie/culte-29.webp">Confiez votre sujet à l’équipe d’intercession.</PageHero>
      <section className="wrap grid gap-10 py-16 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <div className="space-y-5 text-lg leading-relaxed">
          <h2 className="h2">Votre demande est confidentielle</h2>
          <p>Seuls les responsables désignés peuvent la lire. Elle n’est jamais publiée. Le nom et le contact sont facultatifs.</p>
          <p>Pour prier avec nous sur place, rejoignez la nuit de prière de la vision, chaque mercredi à 22h.</p>
          <p className="rounded-xl bg-sky p-5 text-ink">La prière accompagne les soins, elle ne les remplace pas. En cas d’urgence médicale, rendez-vous d’abord à l’hôpital le plus proche.</p>
        </div>
        <PublicForm table="prayer_requests" submit="Confier ma demande" success="Votre demande est bien reçue. Nous la portons dans la prière." fields={[
          { name: "subject", label: "Sujet", type: "select", required: true, options: ["Santé", "Famille", "Travail et études", "Vie spirituelle", "Délivrance", "Action de grâce", "Autre"] },
          { name: "message", label: "Votre demande", type: "textarea", required: true, max: 5000 },
          { name: "name", label: "Votre nom", half: true, autoComplete: "name" }, { name: "contact", label: "Téléphone ou e-mail", half: true, max: 200 },
          { name: "wants_contact", label: "Je souhaite être contacté", type: "checkbox" },
        ]} />
      </section>
    </>
  );
}
