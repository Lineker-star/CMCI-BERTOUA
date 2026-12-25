"use client";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { GalleryItem } from "@/lib/types";
import { CATEGORIES } from "@/lib/utils";
import { Chips, used } from "./filters";
import { useLive } from "./providers";
import { Empty, Photo } from "./ui";

const PAGE = 18;
export function Gallery({ initial }: { initial: GalleryItem[] }) {
  const rows = useLive("gallery_items", initial);
  const [cat, setCat] = useState("");
  const [count, setCount] = useState(PAGE);
  const [index, setIndex] = useState<number | null>(null);
  const shown = rows.filter((g) => !cat || g.category === cat);
  return (
    <>
      <Chips value={cat} onChange={(c) => { setCat(c); setCount(PAGE); }} options={used(rows, "category", CATEGORIES.gallery)} all="Toutes" />
      {!shown.length && <div className="mt-8"><Empty>Les photos arrivent bientôt.</Empty></div>}
      <ul className="mt-8 columns-2 gap-4 lg:columns-3">
        {shown.slice(0, count).map((g, i) => (
          <li key={g.slug} className="mb-4 break-inside-avoid">
            <button type="button" onClick={() => setIndex(i)} aria-label={`Agrandir : ${g.caption}`} className="block w-full overflow-hidden rounded-xl bg-sky">
              <Photo src={g.image_url} alt={g.caption} sizes="(min-width: 1024px) 33vw, 50vw" className="w-full transition-transform duration-500 hover:scale-[1.03]" />
            </button>
          </li>
        ))}
      </ul>
      {count < shown.length && <div className="mt-8 text-center"><button type="button" onClick={() => setCount(count + PAGE)} className="btn-line">Voir plus de photos ({shown.length - count})</button></div>}
      {index !== null && shown[index] && <Lightbox items={shown} index={index} setIndex={setIndex} />}
    </>
  );
}

function Lightbox({ items, index, setIndex }: { items: GalleryItem[]; index: number; setIndex: (i: number | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const touch = useRef(0);
  useEffect(() => { ref.current?.showModal(); }, []);
  const go = (d: number) => setIndex((index + d + items.length) % items.length);
  const g = items[index];
  const btn = "grid size-12 place-items-center rounded-lg bg-night/70 text-white hover:bg-night";
  return (
    <dialog ref={ref} aria-label="Photo agrandie" onClose={() => setIndex(null)} onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 60) go(d < 0 ? 1 : -1); }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-night/95 p-0 text-white">
      <figure className="flex h-full flex-col items-center justify-center gap-4 p-4 sm:px-20">
        <img key={g.slug} src={g.image_url} alt={g.caption} className="max-h-[82vh] max-w-full rounded-lg object-contain" />
        <figcaption className="text-center">{g.caption} <span className="text-white/70">({index + 1} / {items.length})</span></figcaption>
      </figure>
      <button type="button" onClick={() => ref.current?.close()} aria-label="Fermer" className={`${btn} absolute right-3 top-3`}><X /></button>
      <button type="button" onClick={() => go(-1)} aria-label="Photo précédente" className={`${btn} absolute left-3 top-1/2`}><ChevronLeft /></button>
      <button type="button" onClick={() => go(1)} aria-label="Photo suivante" className={`${btn} absolute right-3 top-1/2`}><ChevronRight /></button>
    </dialog>
  );
}
