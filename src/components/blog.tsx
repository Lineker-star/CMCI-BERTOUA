"use client";
import { Check, Share2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { ChurchEvent, Post } from "@/lib/types";
import { CATEGORIES, formatDate, label, matches } from "@/lib/utils";
import { Chips, SearchBox, used } from "./filters";
import { useLive } from "./providers";
import { Empty, Photo, RichText } from "./ui";

// A plain link: articles published since the last build have no pre-rendered page yet.
export function PostCard({ post }: { post: Post }) {
  return (
    <a href={`/blog/${post.slug}/`} className="tile group flex h-full flex-col overflow-hidden transition-colors hover:border-blue">
      <div className="overflow-hidden"><Photo src={post.image_url ?? "/images/bible-ouverte.webp"} alt="" sizes="(min-width: 1024px) 33vw, 100vw" className="aspect-[3/2] w-full object-[center_25%] transition-transform duration-500 group-hover:scale-[1.03]" /></div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm"><span className="font-medium text-brick">{label("posts", post.category)}</span>, {formatDate(post.published_on)}</p>
        <h3 className="mt-2 text-xl font-semibold leading-snug group-hover:text-blue">{post.title}</h3>
        {post.excerpt && <p className="mt-2 leading-relaxed">{post.excerpt}</p>}
      </div>
    </a>
  );
}

export function LatestPosts({ initial }: { initial: Post[] }) {
  const rows = useLive("posts", initial);
  return <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{rows.slice(0, 3).map((p, i) => <li key={p.slug} className={i === 2 ? "sm:hidden lg:block" : ""}><PostCard post={p} /></li>)}</ul>;
}

export function BlogList({ initial }: { initial: Post[] }) {
  const rows = useLive("posts", initial);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const shown = rows.filter((p) => (!cat || p.category === cat) && matches(q, p.title, p.excerpt, p.body));
  return (
    <>
      <div className="mb-8 space-y-4">
        <SearchBox value={q} onChange={setQ} placeholder="Rechercher un article" />
        <Chips value={cat} onChange={setCat} options={used(rows, "category", CATEGORIES.posts)} />
      </div>
      {!shown.length && <Empty>Aucun article ne correspond à cette recherche.</Empty>}
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{shown.map((p) => <li key={p.slug}><PostCard post={p} /></li>)}</ul>
    </>
  );
}

export function Article({ post, more }: { post: Post; more: Post[] }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${location.origin}/blog/${post.slug}/`;
    if (navigator.share) return void navigator.share({ title: post.title, url }).catch(() => {});
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }
  return (
    <>
      <article className="wrap max-w-3xl py-12 sm:py-16">
        <Link href="/blog/" className="link">Tous les articles</Link>
        <h1 className="mt-6 text-4xl font-bold leading-[1.1] sm:text-5xl">{post.title}</h1>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <p><span className="font-medium text-brick">{label("posts", post.category)}</span>, {formatDate(post.published_on)}</p>
          <button type="button" onClick={share} className="btn-line">{copied ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />}{copied ? "Lien copié" : "Partager"}</button>
        </div>
        {post.image_url && <Photo src={post.image_url} alt="" priority className="mt-8 aspect-[3/2] w-full rounded-2xl object-[center_25%]" />}
        {post.excerpt && <p className="mt-8 font-display text-xl font-medium leading-relaxed text-ink">{post.excerpt}</p>}
        <div className="mt-6"><RichText text={post.body} /></div>
      </article>
      {more.length > 0 && (
        <section className="bg-paper py-16">
          <div className="wrap"><h2 className="h2 mb-8">À lire aussi</h2><ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{more.slice(0, 3).map((p) => <li key={p.slug}><PostCard post={p} /></li>)}</ul></div>
        </section>
      )}
    </>
  );
}

/** Shows an article that was published after the last build: /blog/article/?slug=… */
export function LiveArticle({ posts }: { posts: Post[] }) {
  const [post, setPost] = useState<Post | null | undefined>();
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("slug") ?? "";
    (async () => {
      const res = supabase && slug ? await supabase.from("posts").select("*").eq("slug", slug).maybeSingle() : null;
      const found = (res?.data as Post | null) ?? posts.find((p) => p.slug === slug) ?? null;
      setPost(found);
      if (found) document.title = `${found.title} | CMCI Bertoua`;
    })();
  }, [posts]);
  if (post === undefined) return <p role="status" className="wrap py-32 text-center">Chargement de l’article…</p>;
  if (!post) return <div className="wrap py-24"><Empty>Cet article est introuvable. <Link href="/blog/" className="link">Voir tous les articles</Link></Empty></div>;
  return <Article post={post} more={posts.filter((p) => p.slug !== post.slug)} />;
}

export function UpcomingEvents({ initial }: { initial: ChurchEvent[] }) {
  const rows = useLive("events", initial);
  const [today, setToday] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the visitor's date is unknown at build time
  useEffect(() => setToday(Date.now()), []);
  const next = today ? rows.filter((e) => Date.parse(e.ends_at ?? e.starts_at) >= today - 6 * 3_600_000) : [];
  if (!next.length) return null;
  return (
    <section className="wrap py-16 sm:py-20">
      <h2 className="h2 mb-8">Événements à venir</h2>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {next.map((e) => (
          <li key={e.slug} className="tile overflow-hidden">
            {e.image_url && <Photo src={e.image_url} alt="" className="aspect-video w-full" />}
            <div className="p-5">
              <p className="font-medium text-brick">{formatDate(e.starts_at, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" })}</p>
              <h3 className="mt-1 text-xl font-semibold">{e.title}</h3>
              {e.location && <p className="mt-1">{e.location}</p>}
              {e.description && <p className="mt-3 whitespace-pre-line leading-relaxed">{e.description}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
