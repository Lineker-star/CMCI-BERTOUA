"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Newsletter } from "./forms";
import { Facebook, TikTok, YouTube } from "./icons";
import { useSettings } from "./providers";

const COLS = [
  { title: "Découvrir", links: [["/a-propos/", "À propos"], ["/notre-vision/", "Notre vision"], ["/notre-eglise/", "Notre église"], ["/centres/", "Nos centres"], ["/departements/", "Départements"]] },
  { title: "Vivre la foi", links: [["/programmes/", "Programmes"], ["/sermons/", "Sermons et messages"], ["/medias/", "Galerie"], ["/blog/", "Blog"], ["/priere/", "Demande de prière"], ["/dons/", "Soutenir l’œuvre"]] },
];

export function Footer() {
  const s = useSettings();
  if (usePathname().startsWith("/admin")) return null;
  const social = [[s.youtube, "YouTube", YouTube], [s.facebook, "Facebook", Facebook], [s.tiktok, "TikTok", TikTok]] as const;
  return (
    <footer className="bg-night text-white/80">
      <div className="wrap grid gap-8 border-b border-white/15 py-12 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Restez connecté au QG</h2>
          <p className="mt-2 max-w-md">Nos messages, programmes et actualités, directement dans votre boîte mail.</p>
        </div>
        <Newsletter />
      </div>
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
        <div>
          <img src="/logo.webp" alt="" width={64} height={64} className="size-16 rounded-xl bg-white p-1" loading="lazy" />
          <p className="mt-5 max-w-xs leading-relaxed">Église du Quartier Général, Province Spirituelle du QG. Pour la conquête des nations pour Jésus, depuis le cœur de Bertoua.</p>
          <div className="mt-5 flex gap-2">
            {social.map(([href, name, Icon]) => href && <a key={name} href={href} aria-label={name} target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center rounded-lg border border-white/20 hover:bg-white/10 hover:text-white"><Icon /></a>)}
          </div>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h3 className="font-semibold text-white">{c.title}</h3>
            <ul className="mt-3">{c.links.map(([href, label]) => <li key={href}><Link href={href} className="inline-block py-1.5 hover:text-white hover:underline">{label}</Link></li>)}</ul>
          </nav>
        ))}
        <div>
          <h3 className="font-semibold text-white">Contact</h3>
          <address className="mt-3 not-italic leading-relaxed">
            <p>{s.address}</p>
            {[s.phone_1, s.phone_2].map((p) => p && <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="block py-1.5 hover:text-white hover:underline">{p}</a>)}
            <a href={`mailto:${s.email}`} className="block py-1.5 hover:text-white hover:underline">{s.email}</a>
          </address>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="wrap flex flex-wrap justify-between gap-3 py-6 text-sm">
          <p>© {new Date().getFullYear()} CMCI Bertoua. Tous droits réservés.</p>
          <Link href="/confidentialite/" className="hover:text-white hover:underline">Confidentialité</Link>
        </div>
      </div>
    </footer>
  );
}
