"use client";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { BLOCKS } from "@/lib/blocks";
import { m, pick, type I18nText, type Lang, type T } from "@/lib/i18n";
import { comma, formatDate } from "@/lib/utils";
import { useI18n } from "../providers";
import { Empty } from "../ui";
import { RESOURCES } from "./config";
import { DENIED, db, errorText, useRows } from "./db";
import { Head, Notice } from "./shell";

export type Change = { id: number; table_name: string; row_id: string; action: "insert" | "update" | "delete"; before: Record<string, unknown> | null; user_name: string | null; created_at: string };
export const ACTIONS = { insert: m("Création"), update: m("Modification"), delete: m("Suppression") };
const TABLES: Record<string, string> = { pages: m("Page"), sections: m("Section"), nav_items: m("Menu"), ui_texts: m("Texte de l’interface"), site_settings: m("Réglage"), ...Object.fromEntries(RESOURCES.map((r) => [r.table, r.title])) };
export function describe(c: Change, t: T, lang: Lang) {
  const b = c.before, first = b && (b.title ?? b.name ?? b.caption ?? b.label ?? (b.slug as string));
  const name = !b ? "" : c.table_name === "sections" ? `${t(BLOCKS[String(b.type)]?.name ?? String(b.type))} (${b.page})` : pick(first as I18nText | string, lang);
  return `${t(TABLES[c.table_name] ?? c.table_name)}${name ? ` : ${name}` : ""}`;
}
export function History() {
  const { t, lang } = useI18n();
  const { rows, error, setError, load } = useRows<Change>("content_history", "id", false, 200);
  const [ok, setOk] = useState("");
  async function restore(c: Change) {
    if (!c.before || !confirm(t("Remettre cette version en ligne ?"))) return;
    const values = Object.fromEntries(Object.entries(c.before).filter(([k]) => k !== "created_at" && k !== "updated_at"));
    const { error, data } = await db().from(c.table_name).upsert(values).select("id");
    if (error || !data?.length) { setOk(""); return setError(error ? errorText(error) : DENIED); }
    setOk("Version restaurée. Le site est à jour."); load();
  }
  return (
    <div className="max-w-4xl">
      <Head title={t("Historique")} />
      <p>{t("Les 20 dernières versions de chaque élément sont conservées.")}</p>
      <Notice error={error} ok={ok} />
      {rows && !rows.length && <div className="mt-6"><Empty>{t("Aucune modification pour le moment.")}</Empty></div>}
      <ul className="tile mt-6 divide-y divide-line empty:hidden">
        {rows?.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0"><p className="font-medium text-ink">{describe(c, t, lang)}</p><p className="text-sm">{t(ACTIONS[c.action])}{comma(lang)}{c.user_name ?? "?"}{comma(lang)}{formatDate(c.created_at, lang, { dateStyle: "medium", timeStyle: "short", timeZone: undefined })}</p></div>
            {c.before && <button type="button" onClick={() => restore(c)} className="btn-line"><RotateCcw className="size-4" aria-hidden />{c.action === "delete" ? t("Restaurer") : t("Revenir à la version d’avant")}</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
