"use client";
import { useCallback, useEffect, useState } from "react";
import type { Field } from "@/lib/blocks";
import { LANG_CODES, m, type I18nText, type Lang } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/utils";
import type { Row } from "./config";

export const db = () => supabase!;
export type DbError = { code?: string; message: string };
export const errorText = (e: DbError) =>
  e.code === "23505" ? m("Un élément porte déjà ce nom.") : e.code === "42501" ? m("Vous n’avez pas le droit de faire cette action.") : e.code === "23514" || e.code === "22P02" ? m("Une valeur n’est pas valide.")
  : e.code === "42P01" || e.code === "PGRST205" || e.code === "PGRST204" ? m("La base de données n’est pas à jour : exécutez les dernières migrations dans Supabase.") : e.message;

export function useRows<R = Row>(table: string, col: string, ascending: boolean, limit = 2000) {
  const [rows, setRows] = useState<R[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await db().from(table).select("*").order(col, { ascending }).limit(limit);
    if (error) setError(errorText(error)); else { setRows(data as R[]); setError(""); }
  }, [table, col, ascending, limit]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request answers
  useEffect(() => { load(); }, [load]);
  return { rows, setRows, error, setError, load };
}

export async function freeSlug(table: string, name: string) {
  const base = slugify(name) || table.replaceAll("_", "-");
  const { data } = await db().from(table).select("slug").like("slug", `${base}%`);
  const taken = new Set(data?.map((d) => d.slug));
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}

// Collections store French in columns and the rest in "translations"; forms use {fr, en, …} for both.
type Values = Record<string, unknown>;
export function toForm(row: Values, fields: Field[]): Values {
  const tr = (row.translations ?? {}) as Partial<Record<Lang, Values>>;
  return { ...row, ...Object.fromEntries(fields.filter((f) => f.tr).map((f) => [f.name, Object.fromEntries(LANG_CODES.flatMap((l) => { const v = l === "fr" ? row[f.name] : tr[l]?.[f.name]; return v ? [[l, v]] : []; }))])) };
}
export function fromForm(v: Values, fields: Field[], before: Values = {}): Values {
  const out: Values = {};
  const translations = structuredClone((before.translations ?? {}) as Record<string, Values>);
  for (const f of fields) {
    if (!f.tr) { out[f.name] = v[f.name] === "" || v[f.name] === undefined ? null : v[f.name]; continue; }
    const text = (v[f.name] ?? {}) as I18nText;
    out[f.name] = text.fr?.trim() || null;
    for (const l of LANG_CODES) if (l !== "fr") {
      translations[l] = { ...translations[l] };
      if (text[l]?.trim()) translations[l][f.name] = text[l]!.trim(); else delete translations[l][f.name];
      if (!Object.keys(translations[l]).length) delete translations[l];
    }
  }
  return { ...out, translations };
}

/** Texts written in French that have no version in this language. */
export function missing(fields: Field[], v: Values | undefined, lang: Lang): number {
  if (lang === "fr" || !v) return 0;
  return fields.reduce((n, f) => {
    if (f.type === "items") return n + ((v[f.name] as Values[] | undefined) ?? []).reduce((k, i) => k + missing(f.fields!, i, lang), 0);
    const text = v[f.name] as I18nText | undefined;
    return n + (f.tr && text?.fr && !text[lang] ? 1 : 0);
  }, 0);
}
export const count = (fields: Field[], v: Values | undefined): number => !v ? 0 : fields.reduce((n, f) => n + (f.type === "items" ? ((v[f.name] as Values[] | undefined) ?? []).reduce((k, i) => k + count(f.fields!, i), 0) : f.tr && (v[f.name] as I18nText | undefined)?.fr ? 1 : 0), 0);

/** First required field left empty (in French for translated ones). */
export function invalid(fields: Field[], v: Values): string | null {
  for (const f of fields) {
    if (f.type === "items") { for (const i of (v[f.name] as Values[] | undefined) ?? []) { const bad = invalid(f.fields!, i); if (bad) return bad; } continue; }
    const x = f.tr ? (v[f.name] as I18nText | undefined)?.fr?.trim() : v[f.name];
    if (f.required && (x === undefined || x === null || x === "")) return f.label;
  }
  return null;
}
export const DENIED = m("Rien n’a été enregistré : votre rôle ne le permet pas.");
export const SAVED = m("Enregistré. Le site est à jour.");
