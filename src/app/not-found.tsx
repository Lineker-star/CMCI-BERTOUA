"use client";
import Link from "next/link";
import { useEffect } from "react";
export default function NotFound() {
  // Articles published since the last build do not have a page of their own yet.
  useEffect(() => { const m = location.pathname.match(/^\/blog\/([a-z0-9-]+)\/?$/); if (m) location.replace(`/blog/article/?slug=${m[1]}`); }, []);
  return <section className="wrap flex min-h-[65vh] flex-col items-start justify-center py-20"><h1 className="h1">Cette page n’existe pas</h1><p className="mt-5 max-w-xl text-lg">Le lien est peut-être ancien. Repartez de l’accueil ou cherchez ce qu’il vous faut.</p><div className="mt-8 flex flex-wrap gap-3"><Link href="/" className="btn-blue">Retour à l’accueil</Link><Link href="/recherche/" className="btn-line">Rechercher</Link></div></section>;
}
