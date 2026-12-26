"use client";
import { ArrowDown, ArrowUp, Copy, GripVertical, ImagePlus, Paperclip, Plus, Trash2 } from "lucide-react";
import { createContext, useContext, useId, useState, type ReactNode } from "react";
import type { Field } from "@/lib/blocks";
import { LANGS, LANG_CODES, pick, type I18nText, type Lang } from "@/lib/i18n";
import { youtubeId } from "@/lib/utils";
import { useI18n } from "../providers";
import { missing } from "./db";
import { Picker } from "./media";
import { RichEditor } from "./rich";

type Values = Record<string, unknown>;
export const PageLinks = createContext<[href: string, label: string][]>([]);
export const iconBtn = "grid size-11 shrink-0 place-items-center rounded-lg transition-colors hover:bg-sky disabled:opacity-30";
const localDate = (iso: string) => new Date(Date.parse(iso) - new Date(iso).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/** Language of the text being written; a number shows what is still to translate. */
export function LangTabs({ lang, setLang, count }: { lang: Lang; setLang: (l: Lang) => void; count?: (l: Lang) => number }) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={t("Langue du contenu")} className="-mx-5 flex gap-1.5 overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {LANG_CODES.map((l) => {
        const n = count?.(l) ?? 0;
        return <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)} title={n ? t("Textes à traduire : {n}", { n }) : undefined} className="chip gap-2 px-3">{LANGS[l].name}{n > 0 && <span className="rounded-full bg-ember px-1.5 text-xs font-bold text-night">{n}</span>}</button>;
      })}
    </div>
  );
}

/** Reorder by dragging the handle or with the arrows. */
export function Sortable<R>({ rows, id, onChange, children, disabled }: { rows: R[]; id: (r: R) => string; onChange: (rows: R[]) => void; children: (r: R, i: number, handle: ReactNode) => ReactNode; disabled?: boolean }) {
  const { t } = useI18n();
  const [from, setFrom] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const move = (a: number, b: number) => { if (b < 0 || b >= rows.length || a === b) return; const c = [...rows]; c.splice(b, 0, ...c.splice(a, 1)); onChange(c); };
  return (
    <ul className="space-y-2">
      {rows.map((r, i) => (
        <li key={id(r)} className={`rounded-xl ${over === i && from !== i ? "ring-2 ring-cyan" : ""} ${from === i ? "opacity-50" : ""}`}
          onDragOver={(e) => { if (from !== null) { e.preventDefault(); setOver(i); } }} onDrop={(e) => { if (from !== null) { e.preventDefault(); e.stopPropagation(); move(from, i); setFrom(null); setOver(null); } }}>
          {children(r, i, disabled ? null : (
            <span className="flex shrink-0 items-center">
              <span draggable onDragStart={(e) => { setFrom(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); }} onDragEnd={() => { setFrom(null); setOver(null); }} className="hidden cursor-grab p-2 lg:block" aria-hidden><GripVertical className="size-4" /></span>
              <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={t("Monter")} className="grid h-11 w-8 place-items-center rounded hover:bg-sky disabled:opacity-25"><ArrowUp className="size-4" /></button>
              <button type="button" disabled={i === rows.length - 1} onClick={() => move(i, i + 1)} aria-label={t("Descendre")} className="grid h-11 w-8 place-items-center rounded hover:bg-sky disabled:opacity-25"><ArrowDown className="size-4" /></button>
            </span>
          ))}
        </li>
      ))}
    </ul>
  );
}

export function Fields({ fields, value, onChange, lang }: { fields: Field[]; value: Values; onChange: (v: Values) => void; lang: Lang }) {
  return <div className="grid gap-5">{fields.map((f) => <Control key={f.name} f={f} value={value[f.name]} lang={lang} onChange={(x) => onChange({ ...value, [f.name]: x })} />)}</div>;
}

function Control({ f, value, onChange, lang }: { f: Field; value: unknown; onChange: (v: unknown) => void; lang: Lang }) {
  const { t } = useI18n(), id = useId();
  const text = (f.tr ? (value ?? {}) : {}) as I18nText;
  if (f.type === "bool") return <div><label className="flex min-h-11 items-center gap-3 font-medium text-ink"><input type="checkbox" checked={!!(value ?? f.fallback)} onChange={(e) => onChange(e.target.checked)} className="size-5 accent-blue" />{t(f.label)}</label>{f.hint && <p className="text-sm">{t(f.hint)}</p>}</div>;
  if (f.type === "items") return <Items f={f} value={(value ?? []) as Values[]} onChange={onChange} lang={lang} />;
  const v = f.tr ? text[lang] ?? "" : value == null ? "" : String(value);
  const set = (x: string) => onChange(f.tr ? { ...text, [lang]: x } : x);
  const p = { id, className: "field", dir: f.tr ? LANGS[lang].dir : undefined, lang: f.tr ? lang : undefined, "aria-describedby": f.hint ? `${id}-h` : undefined };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-2 font-medium text-ink">{t(f.label)}{f.required && " *"}{f.tr && <span className="rounded bg-sky px-1.5 text-xs font-semibold uppercase text-blue">{lang}</span>}</label>
      {f.type === "rich" ? <RichEditor key={lang} id={id} value={v} onChange={set} lang={f.tr ? lang : "fr"} />
        : f.type === "page" ? <PageSelect id={id} value={v} onChange={set} />
        : f.type === "textarea" ? <textarea {...p} rows={3} value={v} onChange={(e) => set(e.target.value)} />
        : f.type === "select" ? <select {...p} value={v || String(f.fallback ?? "")} onChange={(e) => set(e.target.value)}>{Object.entries(f.options!).map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select>
        : f.type === "image" || f.type === "file" ? <FileInput kind={f.type} id={id} value={v} onChange={set} />
        : f.type === "link" ? <LinkInput id={id} value={v} onChange={set} />
        : f.type === "youtube" ? <YoutubeInput id={id} value={v} onChange={onChange} hint={f.hint} />
        : f.type === "color" ? <div className="flex gap-3"><input type="color" aria-label={t(f.label)} value={/^#[0-9a-f]{6}$/i.test(v) ? v : "#000000"} onChange={(e) => set(e.target.value)} className="h-11 w-16 cursor-pointer rounded-lg border border-line bg-white p-1" /><input {...p} value={v} onChange={(e) => set(e.target.value)} pattern="#[0-9a-fA-F]{6}" dir="ltr" /></div>
        : <input {...p} type={{ number: "number", date: "date", time: "time", datetime: "datetime-local" }[f.type as string] ?? "text"} step={f.step}
            value={f.type === "time" ? v.slice(0, 5) : f.type === "datetime" && v ? localDate(v) : v}
            onChange={(e) => onChange(f.tr ? { ...text, [lang]: e.target.value } : f.type === "number" ? (e.target.value === "" ? null : Number(e.target.value)) : f.type === "datetime" ? (e.target.value ? new Date(e.target.value).toISOString() : null) : e.target.value)} />}
      {f.tr && lang !== "fr" && text.fr && <p className="mt-1.5 line-clamp-3 text-sm" lang="fr" dir="ltr"><strong className="font-semibold">FR</strong> {text.fr}</p>}
      {f.type === "rich" && <p className="mt-1.5 text-sm">{t("Laissez une ligne vide entre les paragraphes.")}</p>}
      {f.hint && <p id={`${id}-h`} className="mt-1.5 text-sm">{t(f.hint)}</p>}
    </div>
  );
}

function FileInput({ kind, id, value, onChange }: { kind: "image" | "file"; id: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false), { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-3">
      {kind === "image" && value && <img src={value} alt={t("Aperçu")} className="h-20 w-28 rounded-lg border border-line bg-paper object-cover" />}
      <button type="button" onClick={() => setOpen(true)} className="btn-line">{kind === "image" ? <ImagePlus className="size-4" aria-hidden /> : <Paperclip className="size-4" aria-hidden />}{kind === "image" ? t("Choisir une photo") : t("Choisir un fichier")}</button>
      {value && <button type="button" onClick={() => onChange("")} className="link min-h-11">{t("Retirer")}</button>}
      <input id={id} dir="ltr" value={value} onChange={(e) => onChange(e.target.value)} placeholder={t("ou collez un lien")} className="field min-w-40 flex-1" />
      {open && <Picker kind={kind} onPick={onChange} onClose={() => setOpen(false)} />}
    </div>
  );
}
function PageSelect({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const pages = useContext(PageLinks), { t } = useI18n();
  return <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}><option value="">{t("Toutes les pages")}</option>{pages.map(([h, l]) => <option key={h} value={h}>{l}</option>)}</select>;
}
export function LinkInput({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const pages = useContext(PageLinks), { t } = useI18n();
  const known = pages.some(([h]) => h === value);
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <select aria-label={t("Page du site")} className="field" value={known ? value : ""} onChange={(e) => onChange(e.target.value)}><option value="">{t("Autre adresse")}</option>{pages.map(([h, l]) => <option key={h} value={h}>{l}</option>)}</select>
      <input id={id} dir="ltr" value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://" className="field" />
    </div>
  );
}
function YoutubeInput({ id, value, onChange }: { id: string; value: string; onChange: (v: string | null) => void; hint?: string }) {
  const [raw, setRaw] = useState(value), { t } = useI18n();
  const ok = !raw || youtubeId(raw);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <input id={id} dir="ltr" value={raw} aria-invalid={!ok} onChange={(e) => { setRaw(e.target.value); onChange(youtubeId(e.target.value)); }} className="field min-w-60 flex-1" />
      {value && <img src={`https://i.ytimg.com/vi/${value}/mqdefault.jpg`} alt={t("Aperçu")} className="h-16 rounded-lg" />}
      {!ok && <p role="alert" className="w-full text-sm font-medium text-brick">{t("Ce lien YouTube n’est pas reconnu.")}</p>}
    </div>
  );
}

function Items({ f, value, onChange, lang }: { f: Field; value: Values[]; onChange: (v: Values[]) => void; lang: Lang }) {
  const { t } = useI18n(), fields = f.fields!;
  const [open, setOpen] = useState<number | null>(null);
  const name = (v: Values, i: number) => fields.filter((x) => x.tr).map((x) => pick(v[x.name] as I18nText, lang)).find(Boolean) || `${i + 1}`;
  const set = (rows: Values[]) => onChange(rows);
  // The rows have no identity of their own: their position is their key.
  const keyed = value.map((v, i) => ({ v, i }));
  return (
    <fieldset className="rounded-xl border border-line bg-paper p-3 sm:p-4">
      <legend className="px-1 font-medium text-ink">{t(f.label)} ({value.length})</legend>
      <Sortable rows={keyed} id={(k) => String(k.i)} onChange={(k) => { setOpen(null); set(k.map((x) => x.v)); }}>
        {({ v }, i, handle) => (
          <div className="rounded-xl border border-line bg-white">
            <div className="flex items-center gap-1 p-1">
              {handle}
              {typeof v.image === "string" && v.image && <img src={v.image} alt="" className="size-10 rounded object-cover" />}
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="min-h-11 min-w-0 flex-1 truncate px-2 text-start font-medium text-ink hover:text-blue">{name(v, i)}</button>
              {missing(fields, v, lang) > 0 && <span className="size-2.5 rounded-full bg-ember" title={t("Traduction incomplète")} />}
              <button type="button" onClick={() => set([...value.slice(0, i + 1), structuredClone(v), ...value.slice(i + 1)])} aria-label={t("Dupliquer")} title={t("Dupliquer")} className={iconBtn}><Copy className="size-4" /></button>
              <button type="button" onClick={() => { setOpen(null); set(value.filter((_, k) => k !== i)); }} aria-label={t("Supprimer")} title={t("Supprimer")} className={`${iconBtn} text-brick hover:bg-brick-soft`}><Trash2 className="size-4" /></button>
            </div>
            {open === i && <div className="border-t border-line p-4"><Fields fields={fields} value={v} lang={lang} onChange={(x) => set(value.map((o, k) => (k === i ? x : o)))} /></div>}
          </div>
        )}
      </Sortable>
      <button type="button" onClick={() => { setOpen(value.length); set([...value, {}]); }} className="btn-line mt-3"><Plus className="size-4" aria-hidden />{t("Ajouter")}</button>
    </fieldset>
  );
}
