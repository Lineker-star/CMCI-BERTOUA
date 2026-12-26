"use client";
import { Copy, ExternalLink, Eye, EyeOff, Monitor, Pencil, Plus, Smartphone, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BLOCKS, type Field } from "@/lib/blocks";
import { m, pick, type I18nText, type Lang } from "@/lib/i18n";
import { HOME, RESERVED } from "@/lib/pages";
import type { Page, Section } from "@/lib/types";
import { matches, slugify } from "@/lib/utils";
import { SearchBox } from "../filters";
import { useI18n } from "../providers";
import { Empty } from "../ui";
import { SAVED, DENIED, db, errorText, missing, useRows } from "./db";
import { Fields, LangTabs, Sortable, iconBtn } from "./fields";
import { Head, Notice, go, useUnsaved } from "./shell";

export const PAGE_FIELDS: Field[] = [
  { name: "title", label: m("Titre de la page"), tr: true, required: true }, { name: "description", label: m("Description pour Google et les partages"), type: "textarea", tr: true },
  { name: "image_url", label: m("Photo de partage"), type: "image" }, { name: "is_published", label: m("Page visible sur le site"), type: "bool", fallback: true },
];
export const pageUrl = (slug: string, lang: Lang) => `/${lang}${slug === HOME ? "/" : `/${slug}/`}`;

export function PagesList() {
  const { t, lang } = useI18n();
  const { rows, error, setError, load } = useRows<Page>("pages", "sort_order", true);
  const sections = useRows<Section>("sections", "sort_order", true).rows;
  const [q, setQ] = useState(""), [busy, setBusy] = useState(false);
  async function create() {
    const title = prompt(t("Titre de la nouvelle page (en français)"))?.trim();
    if (!title) return;
    const base = slugify(title) || "page", taken = new Set([...(rows ?? []).map((p) => p.slug), ...RESERVED]);
    let slug = base; for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
    setBusy(true);
    const { error } = await db().from("pages").insert({ slug, title: { fr: title }, description: {}, sort_order: (rows?.length ?? 0) + 1, is_published: false }).select("id");
    const s = error ? null : await db().from("sections").insert({ page: slug, type: "page_hero", content: { title: { fr: title }, image: "/images/assemblee-debout.webp", position: "center" }, sort_order: 1 });
    setBusy(false);
    if (error || s?.error) return setError(errorText((error ?? s!.error)!));
    go(`/pages/${slug}`);
  }
  async function remove(p: Page) {
    if (!confirm(t("Supprimer la page « {name} » et toutes ses sections ?", { name: pick(p.title, lang) }))) return;
    const { error, data } = await db().from("pages").delete().eq("id", p.id).select("id");
    if (error || !data?.length) setError(error ? errorText(error) : DENIED); else load();
  }
  const shown = rows?.filter((p) => matches(q, pick(p.title, lang), p.slug));
  return (
    <div>
      <Head title={t("Pages du site")}><button type="button" disabled={busy || !rows} onClick={create} className="btn-brick"><Plus className="size-5" aria-hidden />{t("Nouvelle page")}</button></Head>
      <SearchBox value={q} onChange={setQ} placeholder={t("Rechercher une page")} />
      <Notice error={error} />
      {!rows && !error && <p role="status" className="mt-6">{t("Chargement…")}</p>}
      <ul className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
        {shown?.map((p) => {
          const mine = sections?.filter((s) => s.page === p.slug) ?? [], image = p.image_url ?? cover(mine);
          return (
            <li key={p.id} className={`tile flex items-center gap-3 p-3 ${p.is_published ? "" : "opacity-70"}`}>
              {image ? <img src={image.startsWith("/images/") ? image.replace(".webp", "-sm.webp") : image} alt="" loading="lazy" className="h-16 w-24 shrink-0 rounded-lg object-cover" /> : <span className="h-16 w-24 shrink-0 rounded-lg bg-sky" />}
              <a href={`#/pages/${p.slug}`} className="min-w-0 flex-1 hover:text-blue"><span className="block truncate font-display text-lg font-semibold text-ink">{pick(p.title, lang)}</span><span className="block truncate text-sm">{t("Sections : {n}", { n: mine.length })}{!p.is_published && `, ${t("masquée")}`}</span></a>
              <a href={`#/pages/${p.slug}`} aria-label={t("Modifier {name}", { name: pick(p.title, lang) })} className={`${iconBtn} text-blue`}><Pencil className="size-5" /></a>
              {!p.is_system && <button type="button" onClick={() => remove(p)} aria-label={t("Supprimer {name}", { name: pick(p.title, lang) })} className={`${iconBtn} text-brick hover:bg-brick-soft`}><Trash2 className="size-5" /></button>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
const cover = (s: Section[]) => { const c = s[0]?.content as { image?: string; items?: { image?: string }[] } | undefined; return c?.image ?? c?.items?.[0]?.image; };

type Loaded = { page: Page; sections: (Section & { updated_at?: string })[] };
export function PageEdit({ slug }: { slug: string }) {
  const { t } = useI18n();
  const [data, setData] = useState<Loaded | null>(null), [error, setError] = useState(""), [n, setN] = useState(0);
  const load = useCallback(async () => {
    const [p, s] = await Promise.all([db().from("pages").select("*").eq("slug", slug).maybeSingle(), db().from("sections").select("*").eq("page", slug).order("sort_order").order("slug")]);
    if (p.error || s.error) return setError(errorText((p.error ?? s.error)!));
    if (!p.data) return setError("Cette page n’existe plus.");
    setData({ page: p.data as Page, sections: s.data as Section[] }); setN((x) => x + 1);
  }, [slug]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request answers
  useEffect(() => { load(); }, [load]);
  if (error) return <Notice error={error} />;
  if (!data) return <p role="status">{t("Chargement…")}</p>;
  return <PageEditor key={n} saved={n > 1} data={data} reload={load} />;
}

const label = (s: Section, lang: Lang) => pick(((s.content.title ?? s.content.quote) as I18nText | undefined) ?? (s.content.items as { title?: I18nText }[] | undefined)?.[0]?.title, lang);

function PageEditor({ data, reload, saved }: { data: Loaded; reload: () => void; saved: boolean }) {
  const { t, lang: ui } = useI18n();
  const [page, setPage] = useState(data.page), [sections, setSections] = useState(data.sections);
  const [lang, setLang] = useState<Lang>(ui), [open, setOpen] = useState<string>(""), [adding, setAdding] = useState(false), [mobile, setMobile] = useState(() => innerWidth < 768);
  const [dirty, setDirty] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useUnsaved(dirty);
  const change = (next: Section[]) => { setSections(next); setDirty(true); };
  const patch = (slug: string, p: Partial<Section>) => change(sections.map((s) => (s.slug === slug ? { ...s, ...p } : s)));
  const current = sections.find((s) => s.slug === open);
  const visible = useMemo(() => sections.filter((s) => s.is_published), [sections]);

  function add(type: string) {
    const id = crypto.randomUUID(), at = current ? sections.indexOf(current) + 1 : sections.length;
    const content = Object.fromEntries(BLOCKS[type].fields.filter((f) => f.fallback !== undefined).map((f) => [f.name, f.fallback]));
    const s: Section = { id, slug: `section-${id}`, page: page.slug, type, content, sort_order: 0, is_published: true };
    change([...sections.slice(0, at), s, ...sections.slice(at)]); setOpen(s.slug); setAdding(false);
  }
  function duplicate(s: Section) {
    const id = crypto.randomUUID(), i = sections.indexOf(s);
    change([...sections.slice(0, i + 1), { ...structuredClone(s), id, slug: `section-${id}` }, ...sections.slice(i + 1)]);
  }
  async function save() {
    if (!page.title.fr?.trim()) return setError(t("Le champ « {field} » est obligatoire (en français).", { field: t("Titre de la page") }));
    setBusy(true); setError("");
    const fail = (e?: { code?: string; message: string } | null) => { setBusy(false); setError(e ? errorText(e) : DENIED); };
    // Someone else may have saved this page in the meantime.
    const now = await db().from("sections").select("id, updated_at").eq("page", page.slug);
    if (now.error) return fail(now.error);
    const stamp = new Map(data.sections.map((s) => [s.id, s.updated_at]));
    if ((now.data.length !== data.sections.length || now.data.some((s) => stamp.get(s.id) !== s.updated_at)) && !confirm(t("Cette page a été modifiée par quelqu’un d’autre pendant votre travail. Remplacer sa version par la vôtre ?"))) return setBusy(false);
    const p = await db().from("pages").update({ title: page.title, description: page.description, image_url: page.image_url || null, is_published: page.is_published }).eq("id", page.id).select("id");
    if (p.error || !p.data.length) return fail(p.error);
    const old = new Map(data.sections.map((s) => [s.id, s]));
    const rows = sections.map((s, i) => ({ id: s.id, slug: s.slug, page: s.page, type: s.type, content: s.content, is_published: s.is_published, sort_order: i + 1 }))
      .filter((s) => { const o = old.get(s.id); return !o || JSON.stringify([o.content, o.is_published, o.sort_order]) !== JSON.stringify([s.content, s.is_published, s.sort_order]); });
    if (rows.length) { const r = await db().from("sections").upsert(rows).select("id"); if (r.error || r.data.length !== rows.length) return fail(r.error); }
    const gone = data.sections.filter((s) => !sections.some((x) => x.id === s.id)).map((s) => s.id);
    if (gone.length) { const r = await db().from("sections").delete().in("id", gone); if (r.error) return fail(r.error); }
    setBusy(false); setDirty(false); reload();
  }
  return (
    <div>
      <Head title={pick(page.title, ui)} back="/pages">
        {page.is_published && <a href={pageUrl(page.slug, lang)} target="_blank" className="btn-line"><ExternalLink className="size-4" aria-hidden />{t("Voir la page")}</a>}
        <button type="button" onClick={save} disabled={busy || !dirty} className="btn-blue">{busy ? t("Enregistrement…") : t("Enregistrer et publier")}</button>
      </Head>
      <Notice error={error} ok={saved && !dirty ? SAVED : undefined} />
      <div className="mb-5"><LangTabs lang={lang} setLang={setLang} count={(l) => missing(PAGE_FIELDS, page as never, l) + sections.reduce((k, s) => k + missing(BLOCKS[s.type]?.fields ?? [], s.content, l), 0)} /></div>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(380px,5fr)_minmax(0,6fr)] 2xl:grid-cols-[minmax(440px,2fr)_minmax(0,3fr)]">
        <div className="min-w-0 space-y-4">
          <details className="tile p-4" open={!page.is_published || undefined}>
            <summary className="flex min-h-11 list-none items-center font-semibold text-ink hover:text-blue">{t("Réglages de la page")}</summary>
            <div className="mt-4"><Fields fields={PAGE_FIELDS} value={page as never} lang={lang} onChange={(v) => { setPage(v as never); setDirty(true); }} /></div>
          </details>
          <div className="flex items-center justify-between"><h2 className="text-xl font-semibold">{t("Sections")}</h2><button type="button" onClick={() => setAdding(true)} className="btn-line"><Plus className="size-4" aria-hidden />{t("Ajouter une section")}</button></div>
          {!sections.length && <Empty>{t("Cette page est vide. Ajoutez une première section.")}</Empty>}
          <Sortable rows={sections} id={(s) => s.slug} onChange={change}>
            {(s, _i, handle) => {
              const block = BLOCKS[s.type], on = open === s.slug, name = block ? t(block.name) : s.type;
              return (
                <div className={`rounded-xl border bg-white ${on ? "border-blue shadow-lg shadow-ink/5" : "border-line"} ${s.is_published ? "" : "opacity-65"}`} data-section={s.type}>
                  <div className="flex items-center p-1 max-sm:flex-wrap max-sm:justify-end">
                    {handle && <span className="max-sm:me-auto">{handle}</span>}
                    <button type="button" aria-expanded={on} onClick={() => setOpen(on ? "" : s.slug)} className="min-h-11 min-w-0 flex-1 px-2 text-start max-sm:order-first max-sm:basis-full"><span className="block truncate font-semibold text-ink">{name}</span>{label(s, lang) && <span className="block truncate text-sm">{label(s, lang)}</span>}</button>
                    {missing(block?.fields ?? [], s.content, lang) > 0 && <span className="mx-1 size-2.5 shrink-0 rounded-full bg-ember" title={t("Traduction incomplète")} />}
                    <button type="button" onClick={() => patch(s.slug, { is_published: !s.is_published })} aria-label={s.is_published ? t("Masquer") : t("Afficher")} title={s.is_published ? t("Masquer") : t("Afficher")} className={iconBtn}>{s.is_published ? <Eye className="size-4" /> : <EyeOff className="size-4" />}</button>
                    <button type="button" onClick={() => duplicate(s)} aria-label={t("Dupliquer")} title={t("Dupliquer")} className={iconBtn}><Copy className="size-4" /></button>
                    <button type="button" onClick={() => { if (confirm(t("Retirer la section « {name} » ?", { name }))) change(sections.filter((x) => x !== s)); }} aria-label={t("Supprimer")} title={t("Supprimer")} className={`${iconBtn} text-brick hover:bg-brick-soft`}><Trash2 className="size-4" /></button>
                  </div>
                  {on && block && <div className="border-t border-line p-4"><p className="mb-4 text-sm">{t(block.about)}</p><Fields fields={block.fields} value={s.content} lang={lang} onChange={(content) => patch(s.slug, { content })} /></div>}
                </div>
              );
            }}
          </Sortable>
        </div>
        <Preview page={page.slug} sections={visible} lang={lang} open={open} onSelect={setOpen} mobile={mobile} setMobile={setMobile} />
      </div>
      {dirty && <div className="drop sticky bottom-0 z-20 -mx-5 mt-5 border-t border-line bg-white/95 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8 xl:hidden"><button type="button" onClick={save} disabled={busy} className="btn-blue w-full">{busy ? t("Enregistrement…") : t("Enregistrer et publier")}</button></div>}
      {adding && <Catalogue onPick={add} onClose={() => setAdding(false)} />}
    </div>
  );
}

/** The real site in a frame, showing the changes before they are saved. */
function Preview({ page, sections, lang, open, onSelect, mobile, setMobile }: { page: string; sections: Section[]; lang: Lang; open: string; onSelect: (s: string) => void; mobile: boolean; setMobile: (m: boolean) => void }) {
  const { t } = useI18n(), box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState(700), [ready, setReady] = useState(0);
  const post = useCallback((x: object) => frame.current?.contentWindow?.postMessage({ page, ...x }, location.origin), [page]);
  useEffect(() => { const ob = new ResizeObserver(([e]) => setWidth(e.contentRect.width)); ob.observe(box.current!); return () => ob.disconnect(); }, []);
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return; if (e.data?.type === "cmci-ready") setReady((n) => n + 1); if (e.data?.type === "cmci-select") onSelect(e.data.section); };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, [onSelect]);
  useEffect(() => { if (ready) post({ type: "cmci-preview", sections }); }, [ready, sections, post]);
  useEffect(() => { if (open) post({ type: "cmci-focus", section: open }); }, [open, post, ready]);
  const w = mobile ? 390 : 1280, k = Math.min(1, width / w), h = width < 600 ? 620 : 760;
  return (
    <div className="min-w-0 xl:sticky xl:top-6">
      <div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm">{t("Aperçu en direct. Cliquez sur une section pour la modifier.")}</p>
        <div className="flex">{([[false, Monitor, t("Ordinateur")], [true, Smartphone, t("Téléphone")]] as const).map(([v, Icon, l]) => <button key={l} type="button" aria-pressed={mobile === v} aria-label={l} title={l} onClick={() => setMobile(v)} className={`${iconBtn} aria-pressed:bg-blue aria-pressed:text-white`}><Icon className="size-5" /></button>)}</div></div>
      <div ref={box} className="relative overflow-hidden rounded-xl border border-line bg-night/5" style={{ height: h }}>
        <iframe ref={frame} title={t("Aperçu")} src={`/${lang}/page/?slug=${page}`} className="absolute left-0 top-0 origin-top-left border-0 bg-white" style={{ width: w, height: h / k, transform: `scale(${k})`, left: Math.max(0, (width - w * k) / 2) }} dir="ltr" />
      </div>
    </div>
  );
}

function Catalogue({ onPick, onClose }: { onPick: (type: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), { t } = useI18n();
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} className="pop m-auto max-h-[90dvh] w-[min(960px,96vw)] overflow-y-auto rounded-2xl bg-white p-6 text-body backdrop:bg-night/70">
      <div className="mb-4 flex items-center justify-between"><h2 className="text-2xl font-bold">{t("Ajouter une section")}</h2><button type="button" onClick={() => ref.current?.close()} aria-label={t("Fermer")} className={iconBtn}><X /></button></div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(BLOCKS).map(([k, b]) => <li key={k}><button type="button" onClick={() => onPick(k)} className="tile h-full w-full p-4 text-start transition-colors hover:border-blue hover:bg-sky"><span className="block font-semibold text-ink">{t(b.name)}</span><span className="text-sm">{t(b.about)}</span></button></li>)}</ul>
    </dialog>
  );
}
