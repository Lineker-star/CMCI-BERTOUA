"use client";
import { useState } from "react";
import { type Lang } from "@/lib/i18n";
import type { Setting } from "@/lib/types";
import { useI18n } from "../providers";
import { SETTINGS } from "./config";
import { SAVED, DENIED, db, errorText, fromForm, missing, toForm, useRows } from "./db";
import { Fields, LangTabs } from "./fields";
import { Head, Notice, useUnsaved } from "./shell";

const FIELDS = SETTINGS.flatMap((g) => g.fields);
const VALUE = [{ name: "value", label: "", tr: true }];
type V = Record<string, unknown>;
const open = (rows: Setting[]): V => Object.fromEntries(FIELDS.map((f) => { const r = rows.find((x) => x.slug === f.name); return [f.name, !r ? (f.tr ? {} : "") : f.type === "bool" ? r.value.trim().toLowerCase() === "oui" : f.tr ? toForm(r, VALUE).value : r.value]; }));

export function SettingsEditor() {
  const { rows, error, load } = useRows<Setting>("site_settings", "slug", true), { t } = useI18n();
  const [n, setN] = useState(0);
  if (error) return <Notice error={error} />;
  if (!rows) return <p role="status">{t("Chargement…")}</p>;
  return <Editor key={n} rows={rows} saved={n > 0} reload={async () => { await load(); setN(n + 1); }} />;
}
function Editor({ rows, reload, saved }: { rows: Setting[]; reload: () => void; saved: boolean }) {
  const { t, lang: ui } = useI18n();
  const [first] = useState(() => open(rows)), [v, setV] = useState(first), [lang, setLang] = useState<Lang>(ui), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const changed = FIELDS.filter((f) => JSON.stringify(v[f.name]) !== JSON.stringify(first[f.name]));
  useUnsaved(changed.length > 0);
  async function save() {
    const color = changed.find((f) => f.type === "color" && !/^#[0-9a-f]{6}$/i.test(String(v[f.name])));
    if (color) return setError("Une couleur s’écrit # suivi de six chiffres ou lettres, par exemple #0a4fa3.");
    setBusy(true); setError("");
    const done = await Promise.all(changed.map((f) => {
      const row = rows.find((r) => r.slug === f.name), x = v[f.name];
      const values = f.tr ? fromForm({ value: x }, VALUE, row as never) : { value: f.type === "bool" ? (x ? "oui" : "non") : String(x ?? "").trim() };
      return db().from("site_settings").upsert({ slug: f.name, label: row?.label ?? f.label, ...values, value: values.value ?? "" }, { onConflict: "slug" }).select("id");
    }));
    setBusy(false);
    const bad = done.find((d) => d.error || !d.data?.length);
    if (bad) return setError(bad.error ? errorText(bad.error) : DENIED);
    reload();
  }
  return (
    <div className="max-w-4xl">
      <Head title={t("Réglages et apparence")}><button type="button" onClick={save} disabled={busy || !changed.length} className="btn-blue">{busy ? t("Enregistrement…") : t("Enregistrer")}</button></Head>
      <LangTabs lang={lang} setLang={setLang} count={(l) => missing(FIELDS, v, l)} />
      <Notice error={error} ok={saved && !changed.length ? SAVED : undefined} />
      <div className="mt-6 space-y-6">{SETTINGS.map((g) => <section key={g.title} className="tile p-5 sm:p-7"><h2 className="mb-5 text-xl font-semibold">{t(g.title)}</h2><Fields fields={g.fields} value={v} lang={lang} onChange={setV} /></section>)}</div>
    </div>
  );
}
