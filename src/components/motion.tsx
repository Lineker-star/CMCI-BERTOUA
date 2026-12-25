"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import { isRtl, useI18n } from "./providers";

// One observer for the whole page. Hidden states only exist under html[data-anim], which an
// inline script sets when the browser supports them and the visitor accepts motion.
let io: IntersectionObserver | null = null;
const seen = (el: Element) => {
  io ??= new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io!.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
  io.observe(el);
  return () => io!.unobserve(el);
};

type Effect = "up" | "start" | "end" | "zoom" | "clip" | "fade";
export function Reveal({ as: Tag = "div", effect = "up", delay = 0, className = "", children, ...rest }: { as?: ElementType; effect?: Effect; delay?: number; className?: string; children?: ReactNode; [k: string]: unknown }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? seen(ref.current) : undefined), []);
  return <Tag ref={ref} data-reveal={effect} className={className} style={{ "--d": `${delay}ms` } as CSSProperties} {...rest}>{children}</Tag>;
}

/** Headline whose words rise one after the other. */
export function Words({ text }: { text: string }) {
  const words = text.split(" ");
  return <>{words.map((w, i) => <span key={i} className="word"><span style={{ "--i": i } as CSSProperties}>{w}</span>{i < words.length - 1 ? " " : ""}</span>)}</>;
}

/** Counts up to the first number found in "155", "6M+" or "100 km". */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const match = value.match(/^(\D*)(\d+)(.*)$/s);
  const target = match ? Number(match[2]) : 0;
  const [n, setN] = useState(target);
  useEffect(() => {
    const el = ref.current;
    if (!el || !target || target > 9999 || !document.documentElement.hasAttribute("data-anim")) return;
    let raf = 0;
    const ob = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      ob.disconnect();
      const start = performance.now();
      const step = (now: number) => { const p = Math.min(1, (now - start) / 1400); setN(Math.round(target * (1 - (1 - p) ** 4))); if (p < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.6 });
    ob.observe(el);
    return () => { ob.disconnect(); cancelAnimationFrame(raf); };
  }, [target]);
  if (!match) return <span>{value}</span>;
  return <span ref={ref} className="tabular-nums"><span className="sr-only">{value}</span><span aria-hidden>{match[1]}{n}{match[3]}</span></span>;
}

/** Horizontal slider: swipe, arrows and progress line. */
export function Carousel({ children, label, item = "w-[82%] sm:w-[46%] lg:w-[31.5%]", dark = false }: { children: ReactNode[]; label: string; item?: string; dark?: boolean }) {
  const { t, lang } = useI18n();
  const ref = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState({ at: 0, size: 1 });
  const measure = () => {
    const el = ref.current;
    if (el) setPos({ at: Math.abs(el.scrollLeft) / Math.max(1, el.scrollWidth), size: el.clientWidth / Math.max(1, el.scrollWidth) });
  };
  useEffect(() => {
    if (!ref.current) return;
    const ob = new ResizeObserver(measure);
    ob.observe(ref.current);
    return () => ob.disconnect();
  }, [children.length]);
  const go = (d: number) => ref.current?.scrollBy({ left: d * (isRtl(lang) ? -1 : 1) * ref.current.clientWidth * 0.8, behavior: "smooth" });
  const btn = `grid size-12 place-items-center rounded-full border transition-colors disabled:opacity-35 ${dark ? "border-white/30 text-white enabled:hover:bg-white enabled:hover:text-ink" : "border-line text-ink enabled:hover:border-blue enabled:hover:bg-blue enabled:hover:text-white"}`;
  return (
    <div role="group" aria-roledescription="carousel" aria-label={label}>
      <ul ref={ref} onScroll={measure} tabIndex={0} className="carousel -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-3 sm:mx-0 sm:px-0">
        {children.map((c, i) => <Reveal as="li" key={i} delay={Math.min(i, 4) * 80} className={`shrink-0 snap-start ${item}`}>{c}</Reveal>)}
      </ul>
      {pos.size < 0.99 && (
        <div className="mt-6 flex items-center gap-6">
          <div className={`relative h-1 flex-1 overflow-hidden rounded-full ${dark ? "bg-white/20" : "bg-line"}`} aria-hidden><span className="absolute inset-y-0 rounded-full bg-brick" style={{ insetInlineStart: `${pos.at * 100}%`, width: `${pos.size * 100}%` }} /></div>
          <div className="flex gap-2">
            <button type="button" onClick={() => go(-1)} disabled={pos.at < 0.005} aria-label={t("Précédent")} className={btn}><ChevronLeft className="size-5 rtl:rotate-180" /></button>
            <button type="button" onClick={() => go(1)} disabled={pos.at + pos.size > 0.995} aria-label={t("Suivant")} className={btn}><ChevronRight className="size-5 rtl:rotate-180" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
