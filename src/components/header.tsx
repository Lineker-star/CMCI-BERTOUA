"use client";
import { ChevronDown, Menu, Search, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "./providers";

type Item = { href: string; label: string; children?: { href: string; label: string }[] };
export const NAV: Item[] = [
  { href: "/", label: "Accueil" },
  { href: "/a-propos/", label: "À propos", children: [{ href: "/a-propos/", label: "Histoire et serviteurs" }, { href: "/notre-vision/", label: "Notre vision" }] },
  { href: "/notre-eglise/", label: "Notre église", children: [{ href: "/notre-eglise/", label: "L’Église du QG" }, { href: "/mega-eglise/", label: "La Mega Église" }, { href: "/centres/", label: "Nos centres" }, { href: "/departements/", label: "Départements" }] },
  { href: "/vie-spirituelle/", label: "Vie spirituelle", children: [{ href: "/vie-spirituelle/", label: "Grandir dans la foi" }, { href: "/sermons/", label: "Sermons et messages" }, { href: "/priere/", label: "Demande de prière" }] },
  { href: "/programmes/", label: "Programmes" },
  { href: "/medias/", label: "Médias" },
  { href: "/blog/", label: "Blog" },
  { href: "/contact/", label: "Contact" },
];

export function Header() {
  const path = usePathname();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) dialog.current?.showModal(); else dialog.current?.close(); }, [open]);
  const active = (i: Item) => (i.href === "/" ? path === "/" : [i, ...(i.children ?? [])].some((c) => path.startsWith(c.href.slice(0, -1))));
  const account = user ? { href: "/espace/", label: "Mon espace" } : { href: "/connexion/", label: "Se connecter" };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="wrap flex h-18 items-center gap-4">
        <Link href="/" className="flex items-center gap-3" aria-label="CMCI Bertoua, accueil">
          <img src="/logo.webp" alt="" width={48} height={48} className="size-12" />
          <span className="font-display text-lg font-bold leading-none text-ink">CMCI Bertoua<span className="mt-1 hidden text-xs font-normal text-body sm:block">Église du Quartier Général</span></span>
        </Link>
        <nav aria-label="Navigation principale" className="ml-auto hidden xl:block">
          <ul className="flex items-center">
            {NAV.slice(1).map((i) => (
              <li key={i.href} className="group relative">
                <Link href={i.href} aria-current={active(i) ? "page" : undefined} className="flex h-18 items-center gap-1 border-b-2 border-transparent px-2.5 text-[0.95rem] font-medium text-ink hover:text-blue aria-[current=page]:border-brick aria-[current=page]:text-blue">
                  {i.label}{i.children && <ChevronDown className="size-4 opacity-60" aria-hidden />}
                </Link>
                {i.children && (
                  <ul className="invisible absolute left-0 top-full w-60 rounded-b-xl border border-line bg-white p-2 opacity-0 shadow-xl shadow-ink/10 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    {i.children.map((c) => <li key={c.href}><Link href={c.href} className="block rounded-lg px-3 py-2.5 text-[0.95rem] text-ink hover:bg-sky hover:text-blue">{c.label}</Link></li>)}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1 xl:ml-2">
          <Link href="/recherche/" aria-label="Rechercher" className="grid size-11 place-items-center rounded-lg text-ink hover:bg-sky"><Search className="size-5" /></Link>
          <Link href={account.href} aria-label={account.label} className="hidden size-11 place-items-center rounded-lg text-ink hover:bg-sky sm:grid"><UserRound className="size-5" /></Link>
          <Link href="/nous-rejoindre/" className="btn-brick ml-1 hidden sm:inline-flex">Nous rejoindre</Link>
          <button type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" className="grid size-11 place-items-center rounded-lg text-ink hover:bg-sky xl:hidden"><Menu className="size-6" /></button>
        </div>
      </div>

      <dialog ref={dialog} onClose={() => setOpen(false)} onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)} aria-label="Menu" className="m-0 h-dvh max-h-none w-full max-w-none bg-white p-0 xl:hidden">
        <div className="wrap flex h-18 items-center justify-between border-b border-line">
          <span className="font-display text-lg font-bold text-ink">Menu</span>
          <button type="button" onClick={() => setOpen(false)} aria-label="Fermer le menu" className="grid size-11 place-items-center rounded-lg text-ink hover:bg-sky"><X className="size-6" /></button>
        </div>
        <nav aria-label="Navigation mobile" className="wrap py-4">
          <ul className="divide-y divide-line">
            {NAV.map((i) => (
              <li key={i.href} className="py-1">
                {!i.children ? <Link href={i.href} className="block py-3 font-display text-xl font-semibold text-ink">{i.label}</Link> : (
                  <details open={active(i)}>
                    <summary className="flex list-none items-center justify-between py-3 font-display text-xl font-semibold text-ink">{i.label}<ChevronDown className="size-5" aria-hidden /></summary>
                    <ul className="pb-3 pl-4">{i.children.map((c) => <li key={c.href}><Link href={c.href} className="block py-2.5 text-lg">{c.label}</Link></li>)}</ul>
                  </details>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-6 grid gap-3 pb-8 sm:grid-cols-2">
            <Link href="/nous-rejoindre/" className="btn-brick">Nous rejoindre</Link>
            <Link href={account.href} className="btn-line">{account.label}</Link>
          </div>
        </nav>
      </dialog>
    </header>
  );
}
