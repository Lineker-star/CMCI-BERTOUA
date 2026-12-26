"use client";
import { Eye, EyeOff, Images, Pencil, Plus, Share2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LANG_CODES, localizeRow, type Lang } from "@/lib/i18n";
import { matches, slugify } from "@/lib/utils";
import { SearchBox } from "../filters";
import { useI18n } from "../providers";
import { Empty } from "../ui";
import type { Resource, Row } from "./config";
import { DENIED, db, errorText, freeSlug, fromForm, invalid, missing, toForm, useRows } from "./db";
import { Fields, LangTabs, Sortable, iconBtn } from "./fields";
import { upload } from "./media";
import { AdvertPreview, AdvertSource } from "./publish";
import { Head, Notice, go, useUnsaved } from "./shell";

export function ResourceList({ r }: { r: Resource }) {
  const { t, lang } = useI18n();
  const { rows, setRows, error, setError, load } = useRows<Row>(r.table, ...r.order);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [stats, setStats] = useState<Record<string, { views: number; clicks: number }>>({});
  useEffect(() => { if (r.table === "adverts") db().from("advert_stats").select("*").then(({ data }) => setStats(Object.fromEntries((data ?? []).map((x) => [x.advert_id, x])))); }, [r.table]);
  const files = useRef<HTMLInputElement>(null);
  const sortable = r.fields.some((f) => f.name === "sort_order") && !q;
  const act = async (query: PromiseLike<{ error: { code?: string; message: string } | null; data?: unknown }>) => { const { error, data } = await query; if (error) setError(errorText(error)); else if (Array.isArray(data) && !data.length) setError(DENIED); else load(); };
  async function reorder(next: Row[]) {
    setRows(next.map((x, i) => ({ ...x, sort_order: i + 1 })));
    const changed = next.map((x, i) => [x, i + 1] as const).filter(([x, n]) => x.sort_order !== n);
    const done = await Promise.all(changed.map(([x, n]) => db().from(r.table).update({ sort_order: n }).eq("id", x.id)));
    const bad = done.find((d) => d.error);
    if (bad) { setError(errorText(bad.error!)); load(); }
  }
  async function addPhotos(list: File[]) {
    const caption = prompt(t("Légende commune à ces photos (modifiable ensuite)"));
    if (!caption?.trim()) return;
    const batch = Date.now().toString(36), first = Math.max(0, ...(rows ?? []).map((x) => Number(x.sort_order)));
    for (const [i, f] of list.entries()) {
      setMsg(t("Envoi du fichier {i} sur {n}…", { i: i + 1, n: list.length }));
      try {
        const image_url = await upload(f, "image", t);
        const { error } = await db().from("gallery_items").insert({ slug: `${slugify(caption).slice(0, 40) || "photo"}-${batch}-${i + 1}`, image_url, caption: caption.trim(), category: "cultes", sort_order: first + i + 1 });
        if (error) throw new Error(t(errorText(error)));
      } catch (e) { setError((e as Error).message); break; }
    }
    setMsg(""); load();
  }
  const name = (x: Row) => String(localizeRow(x, lang)[r.primary]);
  const shown = rows?.filter((x) => matches(q, name(x), String(x[r.primary]), r.secondary(x, t, lang)));
  const picture = (x: Row) => [x.image_url, ...Object.values((x.translations ?? {}) as Record<string, { image_url?: string }>).map((v) => v.image_url)].find((u) => typeof u === "string" && u) as string ?? "";
  const gaps = (x: Row) => LANG_CODES.filter((l) => missing(r.fields, toForm(x, r.fields), l) > 0);
  return (
    <div>
      <Head title={t(r.title)}>
        {r.table === "gallery_items" && <><input ref={files} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-label={t("Ajouter plusieurs photos")} onChange={(e) => { if (e.target.files?.length) addPhotos([...e.target.files]); e.target.value = ""; }} /><button type="button" onClick={() => files.current?.click()} className="btn-line"><Images className="size-5" aria-hidden />{t("Ajouter plusieurs photos")}</button></>}
        <a href={`#/${r.table}/new`} className="btn-brick"><Plus className="size-5" aria-hidden />{t(r.add)}</a>
      </Head>
      <SearchBox value={q} onChange={setQ} placeholder={t("Rechercher")} />
      <Notice error={error} ok={msg} />
      {!rows && !error && <p role="status" className="mt-6">{t("Chargement…")}</p>}
      {shown && !shown.length && <div className="mt-6"><Empty>{t("Rien à afficher.")}</Empty></div>}
      <div className="mt-6">
        <Sortable rows={shown ?? []} id={(x) => x.id} onChange={reorder} disabled={!sortable}>
          {(x, _i, handle) => (
            <div className={`tile flex items-center p-2 max-sm:flex-wrap max-sm:justify-end sm:gap-3 sm:pe-3 ${x.is_published === false ? "opacity-65" : ""}`}>
              {handle && <span className="max-sm:me-auto">{handle}</span>}
              {picture(x) && <img src={picture(x).startsWith("/images/") ? picture(x).replace(".webp", "-sm.webp") : picture(x)} alt="" loading="lazy" className="hidden size-14 shrink-0 rounded-lg object-cover sm:block" />}
              <a href={`#/${r.table}/${x.id}`} className="min-w-0 flex-1 px-2 py-1.5 hover:text-blue max-sm:order-first max-sm:basis-full"><span className="font-medium text-ink max-sm:line-clamp-2 sm:block sm:truncate">{name(x)}</span><span className="block truncate text-sm">{r.secondary(localizeRow(x, lang), t, lang)}</span></a>
              {stats[x.id] && <span className="text-sm max-sm:me-auto max-sm:px-2">{t("{v} vues, {c} clics", { v: stats[x.id].views, c: stats[x.id].clicks })}</span>}
              {r.table === "posts" && x.is_published !== false && <a href={`#/share/${x.id}`} aria-label={t("Partager {name}", { name: name(x) })} title={t("Partager")} className={`${iconBtn} text-blue`}><Share2 className="size-5" /></a>}
              {gaps(x).length > 0 && <span className="hidden rounded bg-ember/30 px-2 py-0.5 text-xs font-semibold uppercase text-ink md:block" title={t("Traduction incomplète")}>{gaps(x).join(" ")}</span>}
              <button type="button" onClick={() => act(db().from(r.table).update({ is_published: !x.is_published }).eq("id", x.id).select("id"))} aria-label={x.is_published ? t("Masquer") : t("Afficher")} title={x.is_published ? t("Masquer") : t("Afficher")} className={iconBtn}>{x.is_published ? <Eye className="size-5" /> : <EyeOff className="size-5" />}</button>
              <a href={`#/${r.table}/${x.id}`} aria-label={t("Modifier {name}", { name: name(x) })} className={`${iconBtn} text-blue`}><Pencil className="size-5" /></a>
              <button type="button" onClick={() => { if (confirm(t("Supprimer « {name} » ? Vous pourrez le restaurer depuis l’historique.", { name: name(x) }))) act(db().from(r.table).delete().eq("id", x.id).select("id")); }} aria-label={t("Supprimer {name}", { name: name(x) })} className={`${iconBtn} text-brick hover:bg-brick-soft`}><Trash2 className="size-5" /></button>
            </div>
          )}
        </Sortable>
      </div>
    </div>
  );
}

export function ResourceEdit({ r, id }: { r: Resource; id: string }) {
  const { rows, error } = useRows<Row>(r.table, ...r.order), { t } = useI18n();
  const row = rows?.find((x) => x.id === id);
  if (error) return <Notice error={error} />;
  if (!rows) return <p role="status">{t("Chargement…")}</p>;
  if (id !== "new" && !row) return <Empty>{t("Cet élément n’existe plus.")}</Empty>;
  return <Editor r={r} row={row} />;
}

function Editor({ r, row }: { r: Resource; row?: Row }) {
  const { t, lang: ui } = useI18n();
  const [lang, setLang] = useState<Lang>("fr");
  const [v, setV] = useState<Record<string, unknown>>(() => (row ? toForm(row, r.fields) : Object.fromEntries(r.fields.map((f) => [f.name, f.name === "published_on" || f.name === "preached_on" ? new Date().toLocaleDateString("en-CA") : f.fallback]))));
  const [dirty, setDirty] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  useUnsaved(dirty);
  async function save() {
    const bad = invalid(r.fields, v);
    if (bad) return setError(t("Le champ « {field} » est obligatoire (en français).", { field: t(bad) }));
    setBusy(true); setError("");
    const values = fromForm(v, r.fields, row);
    for (const f of r.fields) if (f.fallback !== undefined && values[f.name] === null) values[f.name] = f.fallback;
    if (r.table === "programs") values.day_of_week = Number(values.day_of_week);
    // Leaves out empty columns that an older database does not have.
    for (const k of Object.keys(values)) if (values[k] === null && !(row && k in row)) delete values[k];
    if (!row) values.slug = await freeSlug(r.table, String(values[r.primary]));
    // .select() makes a refusal by the security rules visible (0 row) instead of silent.
    const { data, error } = row ? await db().from(r.table).update(values).eq("id", row.id).select("id") : await db().from(r.table).insert(values).select("id");
    setBusy(false);
    if (error) return setError(errorText(error));
    if (!data?.length) return setError(DENIED);
    if (values.is_featured) await db().from(r.table).update({ is_featured: false }).neq("id", data[0].id).eq("is_featured", true);
    setDirty(false); go(r.table === "posts" && values.is_published !== false && !row ? `/share/${data[0].id}` : `/${r.table}`);
  }
  return (
    <div className={r.table === "posts" ? "max-w-6xl" : "max-w-4xl"}>
      <Head title={row ? String(localizeRow(row, ui)[r.primary]) : t(r.add)} back={`/${r.table}`} />
      <div className="mb-5"><LangTabs lang={lang} setLang={setLang} count={(l) => missing(r.fields, v, l)} /></div>
      {r.table === "adverts" && !row && <AdvertSource onPick={(x) => { setV({ ...v, ...x }); setDirty(true); }} />}
      {r.table === "adverts" && <AdvertPreview r={r} v={v} lang={lang} />}
      <div className="tile p-5 sm:p-8" lang={ui}><Fields fields={r.fields} value={v} lang={lang} onChange={(x) => { setV(x); setDirty(true); }} /></div>
      <Notice error={error} />
      <div className="sticky bottom-0 z-20 -mx-5 mt-5 flex gap-3 border-t border-line bg-paper/95 px-5 py-3 backdrop-blur max-sm:*:flex-1 sm:mx-0 sm:px-0 sm:py-4"><button type="button" onClick={save} disabled={busy} className="btn-blue">{busy ? t("Enregistrement…") : t("Enregistrer")}</button><a href={`#/${r.table}`} className="btn-line">{t("Annuler")}</a></div>
    </div>
  );
}
