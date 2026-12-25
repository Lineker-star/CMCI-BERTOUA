"use client";
import { useEffect, useState } from "react";
import { LANGS, type I18nText, type Lang } from "@/lib/i18n";
import type { UiText } from "@/lib/types";
import { matches } from "@/lib/utils";
import { SearchBox } from "../filters";
import { useI18n } from "../providers";
import { db, errorText, useRows } from "./db";
import { LangTabs } from "./fields";
import { Head, Notice } from "./shell";

/** Buttons, form labels and messages: everything that is not a page section. */
export function Texts() {
  const { t, lang: ui } = useI18n();
  const { rows, error, setError, load } = useRows<UiText>("ui_texts", "slug", true);
  const [lang, setLang] = useState<Lang>(ui), [q, setQ] = useState(""), [dicts, setDicts] = useState<Partial<Record<Lang, Record<string, string>>>>({}), [count, setCount] = useState(40);
  useEffect(() => { Promise.all([import("@/i18n/en/site.json"), import("@/i18n/es/site.json"), import("@/i18n/ar/site.json"), import("@/i18n/zh/site.json"), import("@/i18n/ko/site.json")]).then(([en, es, ar, zh, ko]) => setDicts({ en: en.default, es: es.default, ar: ar.default, zh: zh.default, ko: ko.default })); }, []);
  const own = new Map((rows ?? []).map((r) => [r.slug, r]));
  const keys = Object.keys(dicts.en ?? {});
  const standard = (k: string) => (lang === "fr" ? k : dicts[lang]?.[k] ?? k);
  async function save(key: string, text: string) {
    const value: I18nText = { ...own.get(key)?.value };
    if (!text.trim() || text.trim() === standard(key)) delete value[lang]; else value[lang] = text.trim();
    const r = Object.keys(value).length ? await db().from("ui_texts").upsert({ slug: key, value, is_published: true }, { onConflict: "slug" }).select("id") : await db().from("ui_texts").delete().eq("slug", key).select("id");
    if (r.error) setError(errorText(r.error)); else load();
  }
  const shown = keys.filter((k) => matches(q, k, standard(k), own.get(k)?.value[lang]));
  return (
    <div className="max-w-5xl">
      <Head title={t("Textes de l’interface")} />
      <p className="mb-5 max-w-2xl">{t("Boutons, étiquettes des formulaires et messages du site. Videz un champ pour revenir au texte d’origine. Gardez les mots entre accolades, comme {n}.")}</p>
      <LangTabs lang={lang} setLang={setLang} />
      <div className="mt-4"><SearchBox value={q} onChange={(v) => { setQ(v); setCount(40); }} placeholder={t("Rechercher un texte")} /></div>
      <Notice error={error} />
      <ul className="tile mt-6 divide-y divide-line">
        {rows && shown.slice(0, count).map((k) => {
          const mine = own.get(k)?.value[lang];
          return (
            <li key={`${lang}-${k}`} className="grid gap-2 p-4 sm:grid-cols-2 sm:items-center sm:gap-6"><span lang="fr" className="text-sm">{k}</span>
              <input key={mine} aria-label={k} lang={lang} dir={LANGS[lang].dir} defaultValue={mine ?? standard(k)} onBlur={(e) => { if (e.target.value.trim() !== (mine ?? standard(k))) save(k, e.target.value); }} className={`field ${mine ? "border-blue bg-sky" : ""}`} /></li>
          );
        })}
      </ul>
      {count < shown.length && <button type="button" onClick={() => setCount(count + 80)} className="btn-line mt-4">{t("Afficher plus ({n})", { n: shown.length - count })}</button>}
    </div>
  );
}
