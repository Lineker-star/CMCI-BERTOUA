"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { localizeRow } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import type { Post } from "@/lib/types";
import { comma, CATEGORIES, formatDate, label, matches, readingTime } from "@/lib/utils";
import { Chips, SearchBox, used } from "./filters";
import { Carousel, Reveal } from "./motion";
import { L, useI18n, useLive } from "./providers";
import { RichText } from "./rich-text";
import { ShareButtons } from "./share";
import { Empty, Photo } from "./ui";

// A plain link: articles published since the last build have no pre-rendered page yet.
export function PostCard({ post }: { post: Post }) {
  const { t, to, lang } = useI18n();
  return (
    <a href={to(`/blog/${post.slug}/`)} className="tile lift group flex h-full flex-col overflow-hidden">
      <div className="overflow-hidden"><Photo src={post.image_url ?? "/images/bible-ouverte.webp"} alt="" sizes="(min-width: 1024px) 33vw, 100vw" className="aspect-[3/2] w-full object-[center_25%] zoom" /></div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm"><span className="font-medium text-brick">{t(label("posts", post.category))}</span>{comma(lang)}{formatDate(post.published_on, lang)}</p>
        <h3 className="mt-2 text-xl font-semibold leading-snug group-hover:text-blue">{post.title}</h3>
        {post.excerpt && <p className="mt-2 leading-relaxed">{post.excerpt}</p>}
      </div>
    </a>
  );
}

export function LatestPosts({ title, dark }: { title: string; dark?: boolean }) {
  return <Carousel label={title} dark={dark}>{useLive("posts").slice(0, 9).map((p) => <PostCard key={p.slug} post={p} />)}</Carousel>;
}

export function BlogList() {
  const rows = useLive("posts"), { t } = useI18n();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const shown = rows.filter((p) => (!cat || p.category === cat) && matches(q, p.title, p.excerpt, p.author, p.body));
  return (
    <>
      <div className="mb-8 space-y-4">
        <SearchBox value={q} onChange={setQ} placeholder={t("Rechercher un article")} />
        <Chips value={cat} onChange={setCat} options={used(rows, "category", CATEGORIES.posts)} />
      </div>
      {!shown.length && <Empty>{t("Aucun article ne correspond à cette recherche.")}</Empty>}
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{shown.map((p, i) => <Reveal as="li" key={p.slug} delay={(i % 3) * 90}><PostCard post={p} /></Reveal>)}</ul>
    </>
  );
}

export function Article({ post: raw, more: others }: { post: Post; more: Post[] }) {
  const { t, to, lang } = useI18n();
  const post = useMemo(() => localizeRow(raw, lang), [raw, lang]), more = useMemo(() => others.map((p) => localizeRow(p, lang)), [others, lang]);
  const url = `${SITE_URL}${to(`/blog/${post.slug}/`)}`;
  return (
    <>
      <article className="wrap max-w-3xl py-12 sm:py-16">
        <L href="/blog/" className="link">{t("Tous les articles")}</L>
        <h1 className="mt-6 text-4xl font-bold leading-[1.1] sm:text-5xl">{post.title}</h1>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <p>{post.author && <>{post.author}<br /></>}<span className="font-medium text-brick">{t(label("posts", post.category))}</span>{comma(lang)}{formatDate(post.published_on, lang)}{comma(lang)}{t("{n} min de lecture", { n: readingTime(post.body) })}</p>
          <ShareButtons url={url} title={post.title} />
        </div>
        {post.image_url && <Photo src={post.image_url} alt="" priority className="mt-8 aspect-[3/2] w-full rounded-2xl object-[center_25%]" />}
        {post.excerpt && <p className="mt-8 font-display text-xl font-medium leading-relaxed text-ink">{post.excerpt}</p>}
        <div className="mt-6"><RichText text={post.body} /></div>
        <div className="mt-12 border-t border-line pt-6"><p className="mb-3 font-display text-lg font-semibold text-ink">{t("Partagez cet article")}</p><ShareButtons url={url} title={post.title} text={post.excerpt ? `${post.title}\n\n${post.excerpt}` : post.title} /></div>
      </article>
      {more.length > 0 && (
        <section className="bg-paper py-16">
          <div className="wrap"><h2 className="h2 mb-8">{t("À lire aussi")}</h2><ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{more.slice(0, 3).map((p, i) => <Reveal as="li" key={p.slug} delay={i * 90}><PostCard post={p} /></Reveal>)}</ul></div>
        </section>
      )}
    </>
  );
}

/** Shows an article that was published after the last build: /blog/article/?slug=… */
export function LiveArticle({ posts }: { posts: Post[] }) {
  const [post, setPost] = useState<Post | null | undefined>(), { t, lang } = useI18n();
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("slug") ?? "";
    const known = posts.find((p) => p.slug === slug);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the query string is unknown at build time
    if (known) setPost(known);
    (async () => {
      const res = supabase && slug ? await supabase.from("posts").select("*").eq("slug", slug).maybeSingle() : null;
      const found = (res?.data as Post | null) ?? known ?? null;
      setPost(found);
      if (found) document.title = `${localizeRow(found, lang).title} | CMCI Bertoua`;
    })();
  }, [posts, lang]);
  if (post === undefined) return <p role="status" className="wrap py-32 text-center">{t("Chargement de l’article…")}</p>;
  if (!post) return <div className="wrap py-24"><Empty>{t("Cet article est introuvable.")} <L href="/blog/" className="link">{t("Voir tous les articles")}</L></Empty></div>;
  return <Article post={post} more={posts.filter((p) => p.slug !== post.slug)} />;
}

/** Events that are not over yet; null while the page starts, because the visitor's date is unknown at build time. */
export function useUpcoming() {
  const rows = useLive("events");
  const [today, setToday] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- see above
  useEffect(() => setToday(Date.now()), []);
  return today ? rows.filter((e) => Date.parse(e.ends_at ?? e.starts_at) >= today - 6 * 3_600_000) : [];
}
export function EventCards({ rows }: { rows: ReturnType<typeof useUpcoming> }) {
  const { lang } = useI18n();
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((e, i) => (
        <Reveal as="li" key={e.slug} delay={(i % 3) * 90} className="tile lift group overflow-hidden">
          {e.image_url && <div className="overflow-hidden"><Photo src={e.image_url} alt="" className="zoom aspect-video w-full" /></div>}
          <div className="p-5">
            <p className="font-medium text-brick">{formatDate(e.starts_at, lang, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" })}</p>
            <h3 className="mt-1 text-xl font-semibold">{e.title}</h3>
            {e.location && <p className="mt-1">{e.location}</p>}
            {e.description && <p className="mt-3 whitespace-pre-line leading-relaxed">{e.description}</p>}
          </div>
        </Reveal>
      ))}
    </ul>
  );
}
