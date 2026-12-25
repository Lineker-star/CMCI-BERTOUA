"use client";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { GalleryItem } from "@/lib/types";
import { CATEGORIES } from "@/lib/utils";
import { Chips, used } from "./filters";
import { Carousel, Reveal } from "./motion";
import { isRtl, useI18n, useLive } from "./providers";
import { Empty, Photo } from "./ui";

const PAGE = 18;
export function GalleryStrip({ title, dark }: { title: string; dark?: boolean }) {
  const rows = useLive("gallery_items").slice(0, 12), { t } = useI18n();
  const [index, setIndex] = useState<number | null>(null);
  return (
    <>
      <Carousel label={title} dark={dark} item="w-[78%] sm:w-[44%] lg:w-[38%]">
        {rows.map((g, i) => (
          <button key={g.slug} type="button" onClick={() => setIndex(i)} aria-label={t("Agrandir : {caption}", { caption: g.caption })} className="group relative block w-full overflow-hidden rounded-2xl bg-sky text-start">
            <Photo src={g.image_url} alt={g.caption} sizes="(min-width: 1024px) 38vw, 78vw" className="zoom aspect-[4/3] w-full" />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/85 to-transparent p-5 pt-16 font-medium text-white">{g.caption}</span>
          </button>
        ))}
      </Carousel>
      {index !== null && rows[index] && <Lightbox items={rows} index={index} setIndex={setIndex} />}
    </>
  );
}

export function Gallery() {
  const rows = useLive("gallery_items"), { t } = useI18n();
  const [cat, setCat] = useState("");
  const [count, setCount] = useState(PAGE);
  const [index, setIndex] = useState<number | null>(null);
  const shown = rows.filter((g) => !cat || g.category === cat);
  return (
    <>
      <Chips value={cat} onChange={(c) => { setCat(c); setCount(PAGE); }} options={used(rows, "category", CATEGORIES.gallery)} all={t("Toutes")} />
      {!shown.length && <div className="mt-8"><Empty>{t("Les photos arrivent bientôt.")}</Empty></div>}
      <ul className="mt-8 columns-2 gap-4 lg:columns-3">
        {shown.slice(0, count).map((g, i) => (
          <Reveal as="li" key={g.slug} effect="zoom" delay={(i % 3) * 80} className="mb-4 break-inside-avoid">
            <button type="button" onClick={() => setIndex(i)} aria-label={t("Agrandir : {caption}", { caption: g.caption })} className="group block w-full overflow-hidden rounded-xl bg-sky">
              <Photo src={g.image_url} alt={g.caption} sizes="(min-width: 1024px) 33vw, 50vw" className="zoom w-full" />
            </button>
          </Reveal>
        ))}
      </ul>
      {count < shown.length && <div className="mt-8 text-center"><button type="button" onClick={() => setCount(count + PAGE)} className="btn-line">{t("Voir plus de photos ({n})", { n: shown.length - count })}</button></div>}
      {index !== null && shown[index] && <Lightbox items={shown} index={index} setIndex={setIndex} />}
    </>
  );
}

function Lightbox({ items, index, setIndex }: { items: GalleryItem[]; index: number; setIndex: (i: number | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const touch = useRef(0), { t, lang } = useI18n(), dir = isRtl(lang) ? -1 : 1;
  useEffect(() => { ref.current?.showModal(); }, []);
  const go = (d: number) => setIndex((index + d + items.length) % items.length);
  const g = items[index];
  const btn = "grid size-12 place-items-center rounded-lg bg-night/70 text-white hover:bg-night";
  return (
    <dialog ref={ref} aria-label={t("Photo agrandie")} onClose={() => setIndex(null)} onKeyDown={(e) => { if (e.key === "ArrowRight") go(dir); if (e.key === "ArrowLeft") go(-dir); }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 60) go(d < 0 ? dir : -dir); }}
      className="pop m-0 h-dvh max-h-none w-full max-w-none bg-night/95 p-0 text-white">
      <figure className="flex h-full flex-col items-center justify-center gap-4 p-4 sm:px-20">
        <img key={g.slug} src={g.image_url} alt={g.caption} className="photo-in max-h-[82vh] max-w-full rounded-lg object-contain" />
        <figcaption className="text-center">{g.caption} <span className="text-white/70"><bdi>({index + 1} / {items.length})</bdi></span></figcaption>
      </figure>
      <button type="button" onClick={() => ref.current?.close()} aria-label={t("Fermer")} className={`${btn} absolute end-3 top-3`}><X /></button>
      <button type="button" onClick={() => go(-1)} aria-label={t("Photo précédente")} className={`${btn} absolute start-3 top-1/2`}><ChevronLeft className="rtl:rotate-180" /></button>
      <button type="button" onClick={() => go(1)} aria-label={t("Photo suivante")} className={`${btn} absolute end-3 top-1/2`}><ChevronRight className="rtl:rotate-180" /></button>
    </dialog>
  );
}
