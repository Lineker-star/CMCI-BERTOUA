"use client";
import { ArrowRight, ChevronDown, Mail, MapPin, MessageCircle, Phone, Play } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BLOCKS } from "@/lib/blocks";
import { pick, resolve } from "@/lib/i18n";
import type { Page, Section } from "@/lib/types";
import { CATEGORIES } from "@/lib/utils";
import { BlogList, EventCards, LatestPosts, useUpcoming } from "./blog";
import { CentresExplorer } from "./centres";
import { SiteForm } from "./forms";
import { Gallery, GalleryStrip } from "./gallery";
import { HeroSlider, PageHero, type Slide } from "./hero";
import { Carousel, CountUp, Reveal } from "./motion";
import { L, useI18n, useLive, useRaw, useSettings } from "./providers";
import { WeekClock } from "./schedule";
import { FeaturedSermon, SermonCarousel, SermonLibrary } from "./sermons";
import { RichText } from "./rich-text";
import { Empty, Photo } from "./ui";

type Item = Record<string, string>;
type C = Record<string, string> & { items?: Item[]; show_next?: boolean };
const BG: Record<string, string> = { white: "bg-white", soft: "bg-paper", night: "bg-night text-white/85", blue: "bg-blue text-white/90", brick: "bg-brick text-white/95" };
const isDark = (bg?: string) => bg === "night" || bg === "blue" || bg === "brick";

function Buttons({ c, dark, second = "btn-line" }: { c: Item; dark?: boolean; second?: string }) {
  if (!c.button && !c.button2) return null;
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      {c.button && <L href={c.href} className={dark ? "btn-white" : "btn-blue"}>{c.button}</L>}
      {c.button2 && <L href={c.href2} className={dark ? "btn-glass" : second}>{c.button2}</L>}
    </div>
  );
}

/** Background, title, intro and the "see all" link shared by most sections. */
function Shell({ c, children, wide }: { c: C; children: ReactNode; wide?: boolean }) {
  const dark = isDark(c.background);
  return (
    <section className={`${BG[c.background] ?? BG.white} py-14 sm:py-20 lg:py-24`}>
      {(c.title || c.text || c.button) && (
        <Reveal className="wrap mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="max-w-3xl">{c.title && <h2 className={`h2 ${dark ? "text-white" : ""}`}>{c.title}</h2>}{c.text && <p className="mt-4 max-w-2xl text-lg leading-relaxed">{c.text}</p>}</div>
          {c.button && <L href={c.href} className={`group inline-flex min-h-11 items-center gap-2 font-semibold ${dark ? "text-white" : "text-blue"}`}><span className="underline decoration-current/30 underline-offset-4 group-hover:decoration-current">{c.button}</span><ArrowRight className="size-5 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden /></L>}
        </Reveal>
      )}
      <div className={wide ? "" : "wrap"}>{children}</div>
    </section>
  );
}

function TextBlock({ c }: { c: C }) {
  const dark = isDark(c.background);
  if (c.layout === "column") return <section className={`${BG[c.background] ?? BG.white} py-14 sm:py-20 lg:py-24`}><div className="wrap max-w-3xl">{c.title && <h2 className="h2 mb-6">{c.title}</h2>}<RichText text={c.body ?? ""} /><Buttons c={c} dark={dark} /></div></section>;
  return (
    <section className={`${BG[c.background] ?? BG.white} py-14 sm:py-20 lg:py-24`}>
      <div className="wrap grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <Reveal effect="start"><h2 className={`h2 lg:sticky lg:top-28 ${dark ? "text-white" : ""}`}>{c.title}</h2></Reveal>
        <Reveal delay={120}><RichText text={c.body ?? ""} className="text-lg sm:text-xl" /><Buttons c={c} dark={dark} /></Reveal>
      </div>
    </section>
  );
}

function Split({ c }: { c: C }) {
  const dark = isDark(c.background), end = c.side === "end";
  return (
    <section className={`${BG[c.background] ?? BG.white} py-14 sm:py-20 lg:py-24`}>
      <div className={`wrap grid items-center gap-10 lg:gap-16 ${!c.image ? "" : end ? "lg:grid-cols-[7fr_5fr]" : "lg:grid-cols-[5fr_7fr]"}`}>
        {c.image && <Reveal effect="clip" className={`float overflow-hidden rounded-2xl ${end ? "lg:order-2" : ""}`}><Photo src={c.image} alt="" className={`aspect-[4/5] max-h-[620px] w-full ${c.position === "top" ? "object-top" : ""} max-sm:aspect-square`} /></Reveal>}
        <Reveal delay={150}>
          {c.title && <h2 className={c.quote ? `text-xl font-semibold ${dark ? "text-white" : "text-brick"}` : `h2 ${dark ? "text-white" : ""}`}>{c.title}</h2>}
          {c.quote && <blockquote className={`mt-5 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl ${dark ? "text-white" : "text-ink"}`}>{c.quote}</blockquote>}
          {c.text && <p className="mt-6 max-w-2xl whitespace-pre-line text-lg leading-relaxed">{c.text}</p>}
          {c.signature && <p className="mt-6"><span className={`block font-display text-lg font-semibold ${dark ? "text-white" : "text-ink"}`}>{c.signature}</span>{c.signature_role}</p>}
          <Buttons c={c} dark={dark} />
        </Reveal>
      </div>
    </section>
  );
}

function Stats({ c }: { c: C }) {
  const items = c.items ?? [], dark = isDark(c.background), long = items.some((i) => (i.label ?? "").length > 40);
  return (
    <Shell c={{ ...c, button: "" } as unknown as C}>
      <dl className={`grid gap-y-10 ${long ? "gap-x-12 lg:grid-cols-3" : "grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-6"}`}>
        {items.map((i, k) => (
          <Reveal key={k} delay={k * 90} className={`flex flex-col-reverse justify-end border-s-2 ps-4 ${dark ? "border-ember" : "border-brick"}`}>
            <dt className="mt-2 leading-snug">{i.label}</dt>
            <dd className={`font-display font-extrabold leading-none tracking-tight ${long ? "text-4xl sm:text-5xl" : "text-4xl lg:text-[2.6rem]"} ${dark ? "text-white" : "text-ink"}`}><CountUp value={i.value ?? ""} /></dd>
          </Reveal>
        ))}
      </dl>
    </Shell>
  );
}

function Cards({ c }: { c: C }) {
  const items = c.items ?? [];
  return (
    <Shell c={c}>
      <ul className={`grid gap-5 ${items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
        {items.map((i, k) => (
          <Reveal as="li" key={k} delay={k * 110} className={items.length === 3 && k === 0 ? "sm:col-span-2 lg:col-span-1" : ""}>
            <CardLink href={i.href}>
              {i.image && <Photo src={i.image} alt="" className="zoom absolute inset-0 -z-20 h-full w-full" />}
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/45 to-transparent" />
              <h3 className="text-2xl font-bold text-white sm:text-3xl">{i.title}</h3>
              <p className="mt-2 flex items-end justify-between gap-4 text-white/90">{i.text}{i.href && <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 transition-colors duration-300 group-hover:bg-brick"><ArrowRight className="size-5 rtl:rotate-180" aria-hidden /></span>}</p>
            </CardLink>
          </Reveal>
        ))}
      </ul>
    </Shell>
  );
}
function CardLink({ href, children }: { href?: string; children: ReactNode }) {
  const cls = "group relative isolate flex h-[270px] flex-col justify-end overflow-hidden rounded-2xl bg-night p-6 sm:h-[440px]";
  return href ? <L href={href} className={cls}>{children}</L> : <div className={cls}>{children}</div>;
}

function Quote({ c }: { c: C }) {
  const dark = c.background ? isDark(c.background) : true;
  return (
    <section className={`${BG[c.background] ?? BG.blue} overflow-hidden`}>
      <div className={`wrap grid items-end gap-10 ${c.image ? "lg:grid-cols-[1.7fr_1fr]" : ""}`}>
        <Reveal className="py-16 sm:py-24">
          <blockquote className={`font-display text-3xl font-bold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl ${dark ? "text-white" : "text-ink"}`}>{c.quote}</blockquote>
          <p className="mt-8 text-lg"><span className={`block font-semibold ${dark ? "text-white" : "text-ink"}`}>{c.author}</span>{c.role}</p>
          <Buttons c={c} dark={dark} />
        </Reveal>
        {c.image && <Reveal effect="end" className="mx-auto w-full max-w-sm self-end lg:max-w-none"><Photo src={c.image} alt={c.author ?? ""} className="aspect-[4/5] w-full rounded-t-2xl object-top" /></Reveal>}
      </div>
    </section>
  );
}

function People({ c }: { c: C }) {
  return (
    <section className="py-16 sm:py-24">
      <div className="wrap">
        {c.title && <Reveal><h2 className="h2 mb-12">{c.title}</h2></Reveal>}
        <div className="space-y-20 sm:space-y-28">
          {(c.items ?? []).map((p, i) => (
            <article key={i} id={`personne-${i + 1}`} className="grid items-center gap-8 lg:grid-cols-[5fr_7fr] lg:gap-16">
              {p.image && <Reveal effect="clip" className={`overflow-hidden rounded-2xl ${i % 2 ? "lg:order-2" : ""}`}><Photo src={p.image} alt={p.name} className="aspect-[4/5] max-h-[600px] w-full object-top" /></Reveal>}
              <Reveal effect={i % 2 ? "start" : "end"}>
                <h3 className="text-3xl font-bold leading-tight sm:text-4xl">{p.name}</h3>
                <p className="mt-2 text-lg font-medium text-brick">{p.role}</p>
                {p.text && <div className="mt-6"><RichText text={p.text} /></div>}
                {p.quote && <blockquote className="mt-6 border-s-4 border-brick ps-5 font-display text-xl font-semibold leading-snug text-ink">{p.quote}</blockquote>}
                <Buttons c={p} />
              </Reveal>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq({ c }: { c: C }) {
  return (
    <section className={`${BG[c.background] ?? BG.white} py-14 sm:py-20 lg:py-24`}>
      <div className="wrap grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <Reveal><h2 className={`h2 ${isDark(c.background) ? "text-white" : ""}`}>{c.title}</h2></Reveal>
        <Reveal delay={120} className="space-y-3">
          {(c.items ?? []).map((q, i) => (
            <details key={i} className="group/q tile text-body open:border-blue/40 open:shadow-xl open:shadow-ink/5">
              <summary className="flex min-h-16 list-none items-center justify-between gap-4 px-5 py-4 font-display text-lg font-semibold text-ink">{q.question}<ChevronDown className="size-5 shrink-0 text-brick transition-transform duration-300 group-open/q:rotate-180" aria-hidden /></summary>
              <div className="drop whitespace-pre-line px-5 pb-5 text-lg leading-relaxed">{q.answer}</div>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function Video({ c }: { c: C }) {
  const [on, setOn] = useState(false), { t } = useI18n();
  if (!/^[\w-]{11}$/.test(c.youtube ?? "")) return null;
  return (
    <Shell c={c}>
      <Reveal effect="zoom" className="group relative aspect-video overflow-hidden rounded-2xl bg-night">
        {on ? <iframe src={`https://www.youtube-nocookie.com/embed/${c.youtube}?autoplay=1`} title={c.title || t("Vidéo")} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" />
          : <button type="button" onClick={() => setOn(true)} aria-label={t("Lire la vidéo")} className="h-full w-full"><Photo src={c.image || `https://i.ytimg.com/vi/${c.youtube}/hqdefault.jpg`} alt="" className="zoom h-full w-full opacity-80" /><span className="absolute start-1/2 top-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brick text-white shadow-2xl transition-transform duration-300 group-hover:scale-110 rtl:translate-x-1/2"><Play className="size-8 fill-current" aria-hidden /></span></button>}
      </Reveal>
    </Shell>
  );
}

function Cta({ c }: { c: C }) {
  const dark = c.background ? isDark(c.background) : true;
  return (
    <section className={BG[c.background] ?? BG.brick}>
      <Reveal className="wrap flex flex-wrap items-center justify-between gap-8 py-16 sm:py-20">
        <div className="max-w-3xl"><h2 className={`h2 ${dark ? "text-white" : ""}`}>{c.title}</h2>{c.text && <p className="mt-4 text-lg sm:text-xl">{c.text}</p>}</div>
        {c.button && <L href={c.href} className={`${dark ? "btn-white" : "btn-brick"} btn-lg`}>{c.button}</L>}
      </Reveal>
    </section>
  );
}

function Marquee({ c }: { c: C }) {
  const rows = useLive("departments");
  const list = (copy: boolean) => (
    <ul className="flex flex-wrap gap-x-10 gap-y-3 [[data-anim]_&]:flex-nowrap [[data-anim]_&]:pe-10" aria-hidden={copy || undefined}>
      {rows.map((d) => <li key={d.slug} className="font-display text-3xl font-bold opacity-90 sm:text-5xl [[data-anim]_&]:whitespace-nowrap">{d.name}</li>)}
    </ul>
  );
  return <Shell c={c} wide><div className="overflow-hidden px-5 sm:px-8"><div className="marquee">{list(false)}{list(true)}</div></div></Shell>;
}

function Departments({ c }: { c: C }) {
  const rows = useLive("departments"), { t } = useI18n();
  return (
    <div className="wrap py-10">
      {c.title && <h2 className="h2 pt-6">{c.title}</h2>}{c.text && <p className="mt-4 text-lg">{c.text}</p>}
      {Object.entries(CATEGORIES.departments).map(([key, name]) => {
        const list = rows.filter((d) => d.field === key);
        return list.length > 0 && (
          <section key={key} className="grid gap-6 border-b border-line py-12 last:border-0 lg:grid-cols-[1fr_3fr]">
            <Reveal effect="start"><h2 className="h2 lg:sticky lg:top-28">{t(name)}</h2></Reveal>
            <ul className="grid gap-4 sm:grid-cols-2">{list.map((d, i) => <Reveal as="li" key={d.slug} delay={(i % 2) * 100} className="tile lift p-6"><h3 className="text-xl font-semibold leading-snug">{d.name}</h3>{d.acronym && <p className="mt-1 font-medium text-brick">{d.acronym}</p>}{d.description && <p className="mt-3 text-lg leading-relaxed">{d.description}</p>}</Reveal>)}</ul>
          </section>
        );
      })}
    </div>
  );
}

function FormBlock({ c }: { c: C }) {
  const s = useSettings(), { t } = useI18n();
  return (
    <section className="wrap grid gap-10 py-14 sm:py-20 lg:py-24 lg:grid-cols-[2fr_3fr] lg:gap-16">
      <Reveal effect="start">
        <div className="space-y-6 lg:sticky lg:top-28">
          {c.title && <h2 className="h2">{c.title}</h2>}
          {c.body && <RichText text={c.body} />}
          {c.kind === "donation" && (s.donation_info ? <div className="whitespace-pre-line rounded-xl bg-sky p-5 text-lg text-ink">{s.donation_info}</div>
            : <p className="text-lg">{t("Le bureau du QG vous indiquera comment verser votre don :")} <a className="link" href={`tel:${s.phone_1?.replace(/\s/g, "")}`}><bdi dir="ltr">{s.phone_1}</bdi></a></p>)}
          {c.note && <p className="rounded-xl border border-line bg-paper p-5 text-lg leading-relaxed text-ink">{c.note}</p>}
          {(c.kind === "join" || c.kind === "donation") && <L href="/connexion/" className="link inline-block">{t("Créer un compte")}</L>}
        </div>
      </Reveal>
      <Reveal delay={120}><SiteForm kind={c.kind} /></Reveal>
    </section>
  );
}

function ContactInfo({ c }: { c: C }) {
  const s = useSettings(), { t } = useI18n(), icon = "mt-1 size-5 shrink-0 text-brick";
  return (
    <section className="bg-paper py-14 sm:py-20 lg:py-24">
      <div className="wrap grid items-center gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <Reveal>
          <h2 className="h2 mb-6">{c.title}</h2>
          <ul className="space-y-4 text-lg">
            <li className="flex gap-3"><MapPin className={icon} aria-hidden />{s.address}</li>
            {[s.phone_1, s.phone_2].filter(Boolean).map((p) => <li key={p} className="flex gap-3"><Phone className={icon} aria-hidden /><a className="link" href={`tel:${p.replace(/\s/g, "")}`}><bdi dir="ltr">{p}</bdi></a></li>)}
            <li className="flex gap-3"><Mail className={icon} aria-hidden /><a className="link" href={`mailto:${s.email}`}>{s.email}</a></li>
            {s.whatsapp && <li className="flex gap-3"><MessageCircle className={icon} aria-hidden /><a className="link" href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener noreferrer">{t("Écrire sur WhatsApp")}</a></li>}
          </ul>
          {c.text && <p className="mt-6 text-lg">{c.text}</p>}
          <a className="btn-blue mt-6" href="https://www.google.com/maps/dir/?api=1&destination=4.5786,13.6846" target="_blank" rel="noopener noreferrer">{t("Itinéraire vers le QG")}</a>
        </Reveal>
        <Reveal effect="zoom"><iframe title={t("Plan d’accès au QG")} loading="lazy" className="h-[420px] w-full rounded-2xl border border-line" src="https://www.openstreetmap.org/export/embed.html?bbox=13.6546%2C4.5586%2C13.7146%2C4.5986&layer=mapnik&marker=4.5786%2C13.6846" /></Reveal>
      </div>
    </section>
  );
}

function Events({ c }: { c: C }) {
  const rows = useUpcoming();
  return rows.length ? <Shell c={c}><EventCards rows={rows} /></Shell> : null;
}
const Plain = ({ c, children }: { c: C; children: ReactNode }) => <section className="wrap py-14 sm:py-20">{c.title && <h2 className="h2 mb-4">{c.title}</h2>}{c.text && <p className="mb-8 text-lg">{c.text}</p>}{children}</section>;

const VIEWS: Record<string, (p: { c: C }) => ReactNode> = {
  hero_slider: ({ c }) => <HeroSlider slides={(c.items ?? []) as Slide[]} showNext={!!c.show_next} />,
  page_hero: ({ c }) => <PageHero title={c.title} text={c.text} image={c.image} position={c.position} showNext={!!c.show_next} />,
  text: TextBlock, split: Split, stats: Stats, cards: Cards, quote: Quote, people: People, faq: Faq, video: Video, cta: Cta, marquee: Marquee, departments_grid: Departments, form: FormBlock, contact_info: ContactInfo, events: Events,
  photos: ({ c }) => (
    <Shell c={c}><Carousel label={c.title ?? ""} dark={isDark(c.background)} item="w-[82%] sm:w-[56%] lg:w-[44%]">
      {(c.items ?? []).filter((i) => i.image).map((i, k) => <figure key={k} className="group"><div className="overflow-hidden rounded-2xl"><Photo src={i.image} alt={i.caption ?? ""} className="zoom aspect-[3/2] w-full" /></div>{i.caption && <figcaption className="mt-3">{i.caption}</figcaption>}</figure>)}
    </Carousel></Shell>
  ),
  week: ({ c }) => <Shell c={c}><WeekClock /></Shell>,
  featured_sermon: ({ c }) => <Shell c={c}><Reveal effect="zoom"><FeaturedSermon /></Reveal></Shell>,
  sermon_carousel: ({ c }) => <Shell c={c}><SermonCarousel title={c.title ?? ""} dark={isDark(c.background)} /></Shell>,
  latest_posts: ({ c }) => <Shell c={c}><LatestPosts title={c.title ?? ""} dark={isDark(c.background)} /></Shell>,
  gallery_strip: ({ c }) => <Shell c={c}><GalleryStrip title={c.title ?? ""} dark={isDark(c.background)} /></Shell>,
  sermon_library: ({ c }) => <Plain c={c}><SermonLibrary /></Plain>,
  blog_list: ({ c }) => <Plain c={c}><BlogList /></Plain>,
  centres_map: ({ c }) => <Plain c={c}><CentresExplorer /></Plain>,
  gallery: ({ c }) => <Plain c={c}><Gallery /></Plain>,
};

export function SectionView({ section }: { section: Pick<Section, "type" | "content"> }) {
  const { lang } = useI18n();
  const c = useMemo(() => {
    const defaults = Object.fromEntries((BLOCKS[section.type]?.fields ?? []).filter((f) => f.fallback !== undefined).map((f) => [f.name, f.fallback]));
    return { ...defaults, ...(resolve(section.content, lang) as C) } as C;
  }, [section, lang]);
  const View = VIEWS[section.type];
  return View ? <View c={c} /> : null;
}

/** A page of the CMS: the build's version first, then the current one from the database. */
export function PageView({ slug, initial }: { slug: string; initial?: Page }) {
  const { lang, t } = useI18n();
  const rows = useRaw("sections", undefined, ["page", slug]);
  const start = useMemo(() => (initial ? [initial] : undefined), [initial]);
  const page = useRaw("pages", start, ["slug", slug])[0];
  // The admin shows unsaved changes by sending them to this page inside its preview frame.
  const [draft, setDraft] = useState<Section[] | null>(null);
  useEffect(() => {
    if (window.parent === window) return;
    const on = (e: MessageEvent) => { if (e.origin !== location.origin || e.data?.page !== slug) return; if (e.data.type === "cmci-preview") setDraft(e.data.sections); if (e.data.type === "cmci-focus") { // scrollIntoView would also move the admin around the frame
        const el = document.getElementById(e.data.section);
        if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 72, behavior: "smooth" });
      } };
    addEventListener("message", on);
    window.parent.postMessage({ type: "cmci-ready", page: slug }, location.origin);
    return () => removeEventListener("message", on);
  }, [slug]);
  const sections = draft ?? rows, title = page && pick(page.title, lang);
  useEffect(() => { if (!initial && title) document.title = `${title} | CMCI Bertoua`; }, [initial, title]);
  if (!page && !draft) return <div className="wrap min-h-[50vh] py-32"><Empty>{t("Cette page n’est pas disponible.")} <L href="/" className="link">{t("Retour à l’accueil")}</L></Empty></div>;
  const headed = sections.some((s) => s.type === "hero_slider" || s.type === "page_hero");
  return <>{!headed && <h1 className="h1 wrap pt-16">{title}</h1>}{sections.map((s) => (
    <div key={s.slug} id={s.slug} className={draft ? "preview" : undefined} onClickCapture={draft ? (e) => { e.preventDefault(); e.stopPropagation(); window.parent.postMessage({ type: "cmci-select", section: s.slug }, location.origin); } : undefined}><SectionView section={s} /></div>
  ))}</>;
}
