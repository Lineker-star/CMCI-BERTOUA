"use client";
import { Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Field } from "@/lib/blocks";
import { m, pick, type Lang } from "@/lib/i18n";
import type { NavItem } from "@/lib/types";
import { useI18n } from "../providers";
import { DENIED, db, errorText, missing, useRows } from "./db";
import { Fields, LangTabs, Sortable, iconBtn } from "./fields";
import { Head, Notice } from "./shell";

export const NAV_FIELDS: Field[] = [{ name: "label", label: m("Texte du lien"), tr: true, required: true }, { name: "href", label: m("Lien"), type: "link", required: true }, { name: "is_published", label: m("Visible sur le site"), type: "bool", fallback: true }];
const PLACES: [NavItem["location"], string][] = [["header", m("Menu principal")], ["footer_1", m("Bas de page, colonne 1")], ["footer_2", m("Bas de page, colonne 2")]];

export function Menus() {
  const { t, lang: ui } = useI18n();
  const { rows, setRows, error, setError, load } = useRows<NavItem>("nav_items", "sort_order", true);
  const [lang, setLang] = useState<Lang>(ui), [edit, setEdit] = useState<Partial<NavItem> | null>(null);
  const check = (r: { error: { code?: string; message: string } | null; data?: unknown[] | null }) => { if (r.error || !r.data?.length) { setError(r.error ? errorText(r.error) : DENIED); return false; } return true; };
  async function save() {
    if (!edit?.label?.fr?.trim() || !edit.href) return setError("Le texte en français et le lien sont obligatoires.");
    const v = { location: edit.location, parent: edit.parent ?? null, label: edit.label, href: edit.href, is_published: edit.is_published ?? true };
    const last = Math.max(0, ...(rows ?? []).filter((r) => r.location === edit.location && r.parent === (edit.parent ?? null)).map((r) => r.sort_order));
    if (check(edit.id ? await db().from("nav_items").update(v).eq("id", edit.id).select("id") : await db().from("nav_items").insert({ ...v, sort_order: last + 1 }).select("id"))) { setEdit(null); load(); }
  }
  async function reorder(next: NavItem[]) {
    const order = new Map(next.map((r, i) => [r.id, i + 1])), before = rows!;
    setRows(before.map((r) => (order.has(r.id) ? { ...r, sort_order: order.get(r.id)! } : r)).sort((a, b) => a.sort_order - b.sort_order));
    const done = await Promise.all(before.filter((r) => order.has(r.id) && order.get(r.id) !== r.sort_order).map((r) => db().from("nav_items").update({ sort_order: order.get(r.id) }).eq("id", r.id)));
    const bad = done.find((d) => d.error); if (bad) { setError(errorText(bad.error!)); load(); }
  }
  const form = edit && (
    <div className="rounded-xl border border-blue bg-white p-4">
      <Fields fields={NAV_FIELDS} value={edit as never} lang={lang} onChange={(v) => setEdit(v as never)} />
      <div className="mt-4 flex gap-3"><button type="button" onClick={save} className="btn-blue">{t("Enregistrer")}</button><button type="button" onClick={() => setEdit(null)} className="btn-line">{t("Annuler")}</button></div>
    </div>
  );
  const add = (location: NavItem["location"], parent: string | null, text: string) => edit && !edit.id && edit.location === location && (edit.parent ?? null) === parent ? form
    : <button type="button" onClick={() => setEdit({ location, parent, label: {}, href: "", is_published: true })} className="link inline-flex min-h-11 items-center gap-1.5"><Plus className="size-4" aria-hidden />{text}</button>;
  const list = (location: NavItem["location"], parent: string | null) => {
    const mine = rows!.filter((r) => r.location === location && r.parent === parent);
    return (
      <Sortable rows={mine} id={(r) => r.id} onChange={reorder}>
        {(r, _i, handle) => edit?.id === r.id ? form : (
          <div>
            <div className={`flex items-center rounded-xl border border-line bg-white p-1 max-sm:flex-wrap max-sm:justify-end ${r.is_published ? "" : "opacity-60"}`}>
              {handle && <span className="max-sm:me-auto">{handle}</span>}<div className="min-w-0 flex-1 px-2 max-sm:pt-1.5 max-sm:order-first max-sm:basis-full"><p className="truncate font-medium text-ink">{pick(r.label, lang)}</p><p className="truncate text-sm" dir="ltr">{r.href}</p></div>
              {missing(NAV_FIELDS, r as never, lang) > 0 && <span className="mx-1 size-2.5 rounded-full bg-ember" title={t("Traduction incomplète")} />}
              <button type="button" aria-label={r.is_published ? t("Masquer") : t("Afficher")} onClick={async () => { if (check(await db().from("nav_items").update({ is_published: !r.is_published }).eq("id", r.id).select("id"))) load(); }} className={iconBtn}>{r.is_published ? <Eye className="size-4" /> : <EyeOff className="size-4" />}</button>
              <button type="button" aria-label={t("Modifier {name}", { name: pick(r.label, ui) })} onClick={() => setEdit(r)} className={`${iconBtn} text-blue`}><Pencil className="size-4" /></button>
              <button type="button" aria-label={t("Supprimer {name}", { name: pick(r.label, ui) })} onClick={async () => { if (confirm(t("Supprimer « {name} » ? Vous pourrez le restaurer depuis l’historique.", { name: pick(r.label, ui) })) && check(await db().from("nav_items").delete().eq("id", r.id).select("id"))) load(); }} className={`${iconBtn} text-brick hover:bg-brick-soft`}><Trash2 className="size-4" /></button>
            </div>
            {location === "header" && !parent && <div className="ms-3 mt-2 border-s-2 sm:ms-8 border-line ps-3">{list(location, r.slug)}{add(location, r.slug, t("Ajouter un sous-lien"))}</div>}
          </div>
        )}
      </Sortable>
    );
  };
  return (
    <div>
      <Head title={t("Menus")} />
      <LangTabs lang={lang} setLang={setLang} count={(l) => (rows ?? []).reduce((n, r) => n + missing(NAV_FIELDS, r as never, l), 0)} />
      <Notice error={error} />
      {!rows && !error && <p role="status" className="mt-6">{t("Chargement…")}</p>}
      {rows && <div className="mt-6 grid grid-cols-1 items-start gap-6 md:max-xl:grid-cols-2 xl:grid-cols-[3fr_2fr_2fr]">{PLACES.map(([k, l]) => <section key={k} className={`tile min-w-0 bg-paper p-3 sm:p-4 ${k === "header" ? "md:max-xl:col-span-2" : ""}`}><h2 className="mb-4 text-xl font-semibold">{t(l)}</h2>{list(k, null)}<div className="mt-2">{add(k, null, t("Ajouter un lien"))}</div></section>)}</div>}
    </div>
  );
}
