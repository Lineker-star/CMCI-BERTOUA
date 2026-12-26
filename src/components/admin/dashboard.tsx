"use client";
import { CalendarPlus, FilePlus2, Images, Megaphone, Mic, Settings2, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { BLOCKS, type Field } from "@/lib/blocks";
import { LANGS, LANG_CODES, type Lang } from "@/lib/i18n";
import type { Section } from "@/lib/types";
import { comma, formatDate } from "@/lib/utils";
import { useI18n, type Profile } from "../providers";
import { INBOXES, RESOURCES, SETTINGS } from "./config";
import { count, db, missing, toForm, useRows } from "./db";
import { ACTIONS, describe, type Change } from "./history";
import { NAV_FIELDS } from "./menus";
import { PAGE_FIELDS } from "./pages";
import type { Access } from "./security";
import { Notice } from "./shell";

type Total = { all: number; left: Record<Lang, number> };
type Values = Record<string, unknown>;
/** How much of the content exists in each language. */
async function translations(): Promise<Total> {
  const get = async (table: string) => ((await db().from(table).select("*").limit(2000)).data ?? []) as Values[];
  const total: Total = { all: 0, left: { fr: 0, en: 0, es: 0, ar: 0, zh: 0, ko: 0 } };
  const add = (fields: Field[], v: Values) => { total.all += count(fields, v); for (const l of LANG_CODES) total.left[l] += missing(fields, v, l); };
  const translated = new Set(SETTINGS.flatMap((g) => g.fields).filter((f) => f.tr).map((f) => f.name)), value = [{ name: "value", label: "", tr: true }];
  await Promise.all([
    get("pages").then((r) => r.forEach((x) => add(PAGE_FIELDS, x))), get("nav_items").then((r) => r.forEach((x) => add(NAV_FIELDS, x))),
    get("sections").then((r) => (r as unknown as Section[]).forEach((s) => add(BLOCKS[s.type]?.fields ?? [], s.content))),
    get("site_settings").then((r) => r.filter((x) => translated.has(String(x.slug))).forEach((x) => add(value, toForm(x, value)))),
    ...RESOURCES.map((r) => get(r.table).then((rows) => rows.forEach((x) => add(r.fields, toForm(x, r.fields))))),
  ]);
  return total;
}

export function Dashboard({ me, access }: { me: Profile; access: Access }) {
  const { t, lang } = useI18n(), admin = me.role === "admin";
  const [n, setN] = useState<Record<string, number>>({}), [tr, setTr] = useState<Total | null>(null);
  const history = useRows<Change>("content_history", "id", false, 6);
  useEffect(() => {
    const total = async (table: string, status?: string) => { let q = db().from(table).select("id", { count: "exact", head: true }); if (status) q = q.eq("status", status); const { count } = await q; setN((o) => ({ ...o, [table]: count ?? 0 })); };
    if (admin) for (const i of INBOXES) total(i.table, i.status && Object.keys(i.status)[0]);
    for (const r of RESOURCES) total(r.table);
    total("pages"); translations().then(setTr);
  }, [admin]);
  const quick = [["/posts/new", t("Nouvel article"), FilePlus2], ["/sermons/new", t("Nouveau sermon"), Mic], ["/events/new", t("Nouvel événement"), CalendarPlus], ["/adverts/new", t("Nouvelle publicité"), Megaphone], ["/gallery_items", t("Ajouter plusieurs photos"), Images], ["/settings", t("Lancer le direct"), Settings2]] as const;
  return (
    <div>
      <h1 className="text-3xl font-bold sm:text-4xl">{t("Bonjour")} {me.full_name}</h1>
      <div className="my-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">{quick.map(([h, l, Icon]) => <a key={h} href={`#${h}`} className="btn-line max-sm:min-h-14 max-sm:justify-start max-sm:px-3 max-sm:text-start max-sm:leading-tight"><Icon className="size-4 text-brick" aria-hidden />{l}</a>)}</div>
      <Notice error={history.error} />
      {admin && !access.login_code && <a href="#/security" className="lift mb-8 flex items-center gap-4 rounded-2xl border border-brick/40 bg-brick-soft p-5 text-ink"><ShieldAlert className="size-7 shrink-0 text-brick" aria-hidden /><span><strong className="block font-display text-lg">{t("Protégez l’administration et activez les réponses par e-mail")}</strong>{t("Connectez une messagerie : quelques minutes suffisent.")}</span></a>}
      {admin && <section className="mb-8"><h2 className="mb-3 text-xl font-semibold">{t("À traiter")}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">{INBOXES.map((i) => <li key={i.table}><a href={`#/${i.table}`} className={`lift block h-full rounded-2xl p-4 sm:p-5 ${n[i.table] && i.status ? "bg-brick text-white" : "tile"}`}><span className={`block font-display text-4xl font-bold ${n[i.table] && i.status ? "" : "text-ink"}`}>{n[i.table] ?? "…"}</span><span className="font-medium">{t(i.title)}</span></a></li>)}</ul></section>}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section className="tile p-5 sm:p-7"><h2 className="mb-4 text-xl font-semibold">{t("Traductions")}</h2>
          <ul className="space-y-4">{LANG_CODES.filter((l) => l !== "fr").map((l) => {
            const p = tr && tr.all ? Math.floor(((tr.all - tr.left[l]) / tr.all) * 100) : 0;
            return <li key={l}><div className="mb-1.5 flex justify-between gap-3 text-ink"><span className="font-medium">{LANGS[l].name}</span><span className="text-sm">{!tr ? "…" : tr.left[l] ? t("{p} %, reste {n}", { p, n: tr.left[l] }) : t("Complet")}</span></div><div className="h-2 overflow-hidden rounded-full bg-sky"><div className="h-full rounded-full bg-blue transition-[width] duration-1000" style={{ width: `${p}%` }} /></div></li>;
          })}</ul></section>
        <section className="tile p-5 sm:p-7"><div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-semibold">{t("Dernières modifications")}</h2><a href="#/history" className="link inline-flex min-h-11 items-center">{t("Historique")}</a></div>
          {history.rows && !history.rows.length && <p>{t("Aucune modification pour le moment.")}</p>}
          <ul className="divide-y divide-line">{history.rows?.map((c) => <li key={c.id} className="py-2.5"><p className="truncate font-medium text-ink">{describe(c, t, lang)}</p><p className="text-sm">{t(ACTIONS[c.action])}{comma(lang)}{c.user_name ?? "?"}{comma(lang)}{formatDate(c.created_at, lang, { dateStyle: "medium", timeStyle: "short", timeZone: undefined })}</p></li>)}</ul></section>
      </div>
      <h2 className="mb-3 mt-8 text-xl font-semibold">{t("Contenu")}</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">{[["pages", t("Pages")], ...RESOURCES.map((r) => [r.table, t(r.title)])].map(([k, l]) => <li key={k}><a href={`#/${k}`} className="tile lift block h-full p-4"><span className="block font-display text-3xl font-bold text-ink">{n[k] ?? "…"}</span><span className="text-sm">{l}</span></a></li>)}</ul>
    </div>
  );
}
