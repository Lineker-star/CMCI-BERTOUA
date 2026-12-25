"use client";
import { FileText, Headphones, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Sermon } from "@/lib/types";
import { CATEGORIES, duration, formatDate, label, matches } from "@/lib/utils";
import { Chips, SearchBox, used } from "./filters";
import { useLive, useSettings } from "./providers";
import { Empty, Photo } from "./ui";

const when = (s: Sermon) => (s.preached_on.endsWith("-01") ? formatDate(s.preached_on, { month: "long", year: "numeric" }) : formatDate(s.preached_on));
const thumb = (s: Sermon) => s.image_url ?? (s.youtube_id ? `https://i.ytimg.com/vi/${s.youtube_id}/hqdefault.jpg` : "/images/bible-ouverte.webp");
const best = (rows: Sermon[]) => rows.find((s) => s.is_featured) ?? rows[0];

function Player({ sermon, onClose }: { sermon: Sermon; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} aria-label={sermon.title} className="m-auto w-[min(960px,94vw)] rounded-2xl bg-night p-0 text-white backdrop:bg-night/80">
      <div className="flex items-center justify-between gap-4 py-2 pl-5 pr-2">
        <h3 className="font-semibold text-white">{sermon.title}</h3>
        <button type="button" onClick={() => ref.current?.close()} aria-label="Fermer" className="grid size-11 place-items-center rounded-lg hover:bg-white/10"><X className="size-5" /></button>
      </div>
      {sermon.youtube_id && <iframe src={`https://www.youtube-nocookie.com/embed/${sermon.youtube_id}?autoplay=1`} title={sermon.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="aspect-video w-full" />}
    </dialog>
  );
}

function Actions({ s, onPlay, dark = false }: { s: Sermon; onPlay: () => void; dark?: boolean }) {
  const { youtube } = useSettings();
  const line = dark ? "btn-glass" : "btn-line";
  return (
    <div className="flex flex-wrap gap-2">
      {s.youtube_id ? <button type="button" onClick={onPlay} className="btn-brick"><Play className="size-4 fill-current" aria-hidden />Regarder</button>
        : <a href={youtube} target="_blank" rel="noopener noreferrer" className={line}>Voir la chaîne YouTube</a>}
      {s.audio_url && <a href={s.audio_url} target="_blank" rel="noopener noreferrer" className={line}><Headphones className="size-4" aria-hidden />Écouter</a>}
      {s.notes_url && <a href={s.notes_url} target="_blank" rel="noopener noreferrer" className={line}><FileText className="size-4" aria-hidden />Notes PDF</a>}
    </div>
  );
}

export function FeaturedSermon({ initial }: { initial: Sermon[] }) {
  const s = best(useLive("sermons", initial));
  const [open, setOpen] = useState(false);
  if (!s) return null;
  return (
    <article className="grid overflow-hidden rounded-2xl bg-night text-white lg:grid-cols-[5fr_7fr]">
      <Photo src={thumb(s)} alt={s.speaker} className="h-72 w-full object-[center_20%] lg:h-full lg:max-h-[440px]" />
      <div className="flex flex-col justify-center gap-5 p-7 sm:p-10 lg:p-12">
        <p className="text-ember">{label("sermons", s.category)}, {when(s)}</p>
        <h3 className="text-3xl font-bold leading-tight text-white sm:text-4xl">{s.title}</h3>
        {s.summary && <p className="max-w-xl text-lg leading-relaxed text-white/85">{s.summary}</p>}
        <p className="font-medium">{s.speaker}</p>
        <Actions s={s} onPlay={() => setOpen(true)} dark />
      </div>
      {open && <Player sermon={s} onClose={() => setOpen(false)} />}
    </article>
  );
}

export function SermonLibrary({ initial }: { initial: Sermon[] }) {
  const rows = useLive("sermons", initial);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState<Sermon | null>(null);
  const shown = rows.filter((s) => (!cat || s.category === cat) && matches(q, s.title, s.speaker, s.summary, label("sermons", s.category)));
  return (
    <>
      <div className="mb-8 space-y-4">
        <SearchBox value={q} onChange={setQ} placeholder="Rechercher un sermon, un orateur, un thème" />
        <Chips value={cat} onChange={setCat} options={used(rows, "category", CATEGORIES.sermons)} />
        <p role="status">{shown.length} {shown.length > 1 ? "messages" : "message"}</p>
      </div>
      {!shown.length && <Empty>Aucun message ne correspond. Essayez un autre mot ou une autre catégorie.</Empty>}
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((s) => (
          <li key={s.slug} className="tile flex flex-col overflow-hidden">
            <Photo src={thumb(s)} alt="" sizes="(min-width: 1024px) 33vw, 100vw" className="aspect-video w-full object-[center_20%]" />
            <div className="flex flex-1 flex-col p-5">
              <p className="text-sm font-medium text-brick">{label("sermons", s.category)}</p>
              <h3 className="mt-1 text-xl font-semibold leading-snug">{s.title}</h3>
              <p className="mb-5 mt-2">{s.speaker}<br />{when(s)}{s.duration_min ? `, ${duration(s.duration_min)}` : ""}</p>
              <div className="mt-auto"><Actions s={s} onPlay={() => setOpen(s)} /></div>
            </div>
          </li>
        ))}
      </ul>
      {open && <Player sermon={open} onClose={() => setOpen(null)} />}
    </>
  );
}
