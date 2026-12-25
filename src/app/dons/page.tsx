import Link from "next/link";
import { DonationInfo } from "@/components/donation-info";
import { PublicForm } from "@/components/forms";
import { PageHero } from "@/components/ui";
import { page } from "@/lib/site";
export const metadata = page("Soutenir l’œuvre", "Dîmes, offrandes, missions et construction de la Mega Église : soutenez l’œuvre du QG.", "/dons/");
export default function Give() {
  return (
    <>
      <PageHero title="Soutenir l’œuvre" image="/images/mega-eglise-chantier.webp">Missions, œuvres de miséricorde, construction de la Mega Église : chaque don fait avancer la mission.</PageHero>
      <section className="wrap grid gap-10 py-16 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <div className="space-y-5 text-lg leading-relaxed">
          <h2 className="h2">Comment ça se passe</h2>
          <p>Ce formulaire enregistre votre intention de don. Aucun paiement n’est prélevé en ligne.</p>
          <DonationInfo />
          <p>Une fois votre versement reçu, le bureau le confirme. Avec un <Link href="/connexion/" className="link">compte membre</Link>, vous retrouvez l’historique de vos dons.</p>
          <p className="rounded-xl border border-line p-5 text-ink">Ne donnez jamais à un numéro reçu par message sans l’avoir vérifié auprès du bureau du QG.</p>
        </div>
        <PublicForm table="donations" submit="Enregistrer mon intention" success="Merci pour votre générosité. Le bureau du QG vous contactera au numéro indiqué." fields={[
          { name: "amount_xaf", label: "Montant en FCFA", type: "number", required: true, min: 100, max: 100000000, half: true }, { name: "purpose", label: "Pour", type: "select", required: true, half: true, options: ["Offrande", "Dîme", "Missions", "Construction de la Mega Église", "Œuvres de miséricorde"] },
          { name: "full_name", label: "Nom complet", required: true, half: true, autoComplete: "name" }, { name: "phone", label: "Téléphone", type: "tel", required: true, half: true, max: 40, autoComplete: "tel" },
          { name: "email", label: "E-mail", type: "email", max: 200, autoComplete: "email" }, { name: "message", label: "Un mot", type: "textarea", max: 2000 },
        ]} />
      </section>
    </>
  );
}
