import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PublicForm } from "@/components/forms";
import { PageHero } from "@/components/ui";
import { getSettings } from "@/lib/data";
import { page } from "@/lib/site";
export const metadata = page("Contact", "Écrivez au bureau du QG de la CMCI à Bertoua, appelez-nous ou venez nous voir à Koumé.", "/contact/");
export default async function Contact() {
  const s = await getSettings();
  return (
    <>
      <PageHero title="Parlons ensemble" image="/images/qg-exterieur.webp">De Bertoua pour les nations : votre place est ici.</PageHero>
      <section className="wrap grid gap-10 py-16 lg:grid-cols-[3fr_2fr]">
        <div>
          <h2 className="h2 mb-6">Écrivez-nous</h2>
          <PublicForm table="contact_messages" submit="Envoyer le message" success="Votre message est bien arrivé au bureau du QG. Merci !" fields={[
            { name: "first_name", label: "Prénom", required: true, half: true, max: 80, autoComplete: "given-name" }, { name: "last_name", label: "Nom", half: true, max: 80, autoComplete: "family-name" },
            { name: "email", label: "E-mail", type: "email", required: true, half: true, max: 200, autoComplete: "email" }, { name: "phone", label: "Téléphone", type: "tel", half: true, max: 40, autoComplete: "tel" },
            { name: "locality", label: "Localité", half: true }, { name: "recipient", label: "Destinataire", type: "select", required: true, half: true, options: ["Bureau du Pasteur Résident", "Département Missionnaire", "Médias & Communication", "Administration", "Autres"] },
            { name: "message", label: "Votre message", type: "textarea", required: true, max: 5000 },
          ]} />
        </div>
        <div>
          <h2 className="h2 mb-6">Bureau du QG</h2>
          <ul className="space-y-4 text-lg">
            <li className="flex gap-3"><MapPin className="mt-1 size-5 shrink-0 text-brick" aria-hidden />{s.address}</li>
            {[s.phone_1, s.phone_2].filter(Boolean).map((p) => <li key={p} className="flex gap-3"><Phone className="mt-1 size-5 shrink-0 text-brick" aria-hidden /><a className="link" href={`tel:${p.replace(/\s/g, "")}`}>{p}</a></li>)}
            <li className="flex gap-3"><Mail className="mt-1 size-5 shrink-0 text-brick" aria-hidden /><a className="link" href={`mailto:${s.email}`}>{s.email}</a></li>
            <li className="flex gap-3"><MessageCircle className="mt-1 size-5 shrink-0 text-brick" aria-hidden /><a className="link" href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a></li>
          </ul>
          <p className="mt-4 text-lg">Du lundi au dimanche, à toute heure.</p>
          <iframe title="Plan d’accès au QG" loading="lazy" className="mt-6 h-80 w-full rounded-2xl border border-line" src="https://www.openstreetmap.org/export/embed.html?bbox=13.6546%2C4.5586%2C13.7146%2C4.5986&layer=mapnik&marker=4.5786%2C13.6846" />
          <a className="link mt-3 inline-block" href="https://www.google.com/maps/dir/?api=1&destination=4.5786,13.6846" target="_blank" rel="noopener noreferrer">Itinéraire vers le QG</a>
        </div>
      </section>
    </>
  );
}
