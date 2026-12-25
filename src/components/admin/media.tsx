"use client";
import { FileAudio, FileText, Trash2, Upload, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { T } from "@/lib/i18n";
import { matches, slugify } from "@/lib/utils";
import { SearchBox } from "../filters";
import { useI18n } from "../providers";
import { Empty } from "../ui";
import { db } from "./db";

export const Bundled = createContext<string[]>([]); // photos shipped with the site
type Kind = "image" | "file";
const isImage = (u: string) => /\.(webp|png|jpe?g|avif)$/i.test(u);

/** Phone photos weigh several MB: resize them in the browser before upload. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("encode"))), "image/webp", 0.82));
}
/** Uploads one file and returns its public address. Throws a message ready to show. */
export async function upload(file: File, kind: Kind, t: T): Promise<string> {
  if (file.size > (kind === "image" ? 40 : 10) * 1024 * 1024) throw new Error(t("Fichier trop lourd."));
  let body: Blob = file, ext = file.name.split(".").pop()!.toLowerCase();
  if (kind === "image") { try { body = await shrink(file); ext = "webp"; } catch { throw new Error(t("Ce fichier n’a pas pu être lu.")); } }
  const path = `${new Date().getFullYear()}/${slugify(file.name.replace(/\.\w+$/, "")).slice(0, 50) || "fichier"}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await db().storage.from("media").upload(path, body, { contentType: body.type, cacheControl: "31536000" });
  if (error) throw new Error(`${t("Échec de l’envoi.")} ${error.message}`);
  return db().storage.from("media").getPublicUrl(path).data.publicUrl;
}

type Item = { path: string; url: string };
async function listFiles(): Promise<Item[]> {
  const box = db().storage.from("media"), opts = { limit: 1000, sortBy: { column: "created_at", order: "desc" } };
  const { data: folders, error } = await box.list("", opts);
  if (error) throw error;
  const out: Item[] = [];
  for (const f of [...(folders ?? [])].sort((a, b) => b.name.localeCompare(a.name))) {
    if (f.id) { out.push({ path: f.name, url: box.getPublicUrl(f.name).data.publicUrl }); continue; }
    const { data } = await box.list(f.name, opts);
    for (const x of data ?? []) if (x.id) out.push({ path: `${f.name}/${x.name}`, url: box.getPublicUrl(`${f.name}/${x.name}`).data.publicUrl });
  }
  return out;
}

/** Where a file is used, so that nobody deletes a photo that is on the site. */
async function uses(url: string) {
  const tables = ["sections", "pages", "posts", "sermons", "events", "gallery_items", "site_settings"];
  const all = await Promise.all(tables.map((x) => db().from(x).select("*").limit(2000)));
  return all.reduce((n, r) => n + (r.data ?? []).filter((row) => JSON.stringify(row).includes(url)).length, 0);
}

export function Library({ kind, onPick }: { kind?: Kind; onPick?: (url: string) => void }) {
  const { t } = useI18n(), bundled = useContext(Bundled);
  const [mine, setMine] = useState<Item[] | null>(null);
  const [tab, setTab] = useState<"mine" | "site">("mine");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [over, setOver] = useState(false);
  const load = useCallback(() => listFiles().then(setMine, (e) => { setMine([]); setMsg(e.message); }), []);
  useEffect(() => { load(); }, [load]);
  async function add(list: FileList | null) {
    const files = [...(list ?? [])]; // the input empties its own list as soon as it is reset
    if (!files.length) return;
    let last = "";
    for (const [i, f] of files.entries()) {
      setMsg(t("Envoi du fichier {i} sur {n}…", { i: i + 1, n: files.length }));
      try { last = await upload(f, f.type.startsWith("image/") ? "image" : "file", t); } catch (e) { setMsg((e as Error).message); return load(); }
    }
    setMsg(t("Fichiers ajoutés : {n}", { n: files.length }));
    if (onPick && files.length === 1) return onPick(last);
    load();
  }
  async function remove(i: Item) {
    const n = await uses(i.url);
    if (!confirm(n ? t("Ce fichier est utilisé sur le site ({n}). Le supprimer quand même ?", { n }) : t("Supprimer définitivement ce fichier ?"))) return;
    const { error } = await db().storage.from("media").remove([i.path]);
    if (error) setMsg(error.message); else load();
  }
  const list = (tab === "mine" ? mine ?? [] : bundled.map((url) => ({ path: url.replace("/images/", ""), url }))).filter((i) => matches(q, i.path) && (!kind || isImage(i.url) === (kind === "image")));
  return (
    <div>
      <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors has-[:focus-visible]:border-blue ${over ? "border-blue bg-sky" : "border-line bg-paper hover:border-blue"}`}>
        <Upload className="size-7 text-blue" aria-hidden /><span className="font-semibold text-ink">{t("Déposez vos fichiers ici, ou cliquez pour choisir")}</span>
        <span className="text-sm">{kind === "file" ? t("PDF ou MP3, 10 Mo au maximum.") : t("Les photos sont allégées automatiquement.")}</span>
        <input type="file" multiple className="sr-only" aria-label={t("Ajouter des fichiers")} accept={kind === "image" ? "image/*" : kind === "file" ? ".pdf,.mp3" : "image/*,.pdf,.mp3"} onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      </label>
      <p role="status" className="my-3 min-h-6 text-sm font-medium text-ink">{msg}</p>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {kind !== "file" && (["mine", "site"] as const).map((k) => <button key={k} type="button" className="chip" aria-pressed={tab === k} onClick={() => setTab(k)}>{k === "mine" ? t("Fichiers envoyés") : t("Photos du site")}</button>)}
        <SearchBox value={q} onChange={setQ} placeholder={t("Rechercher un fichier")} />
      </div>
      {tab === "mine" && !mine && <p>{t("Chargement…")}</p>}
      {(tab === "site" || mine) && !list.length && <Empty>{t("Aucun fichier.")}</Empty>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {list.slice(0, 200).map((i) => {
          const view = isImage(i.url) ? <img src={i.url.startsWith("/images/") ? i.url.replace(".webp", "-sm.webp") : i.url} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
            : <span className="grid aspect-[4/3] place-items-center bg-sky text-blue">{/mp3$/i.test(i.url) ? <FileAudio className="size-10" aria-hidden /> : <FileText className="size-10" aria-hidden />}</span>;
          return (
            <li key={i.path} className="tile overflow-hidden">
              {onPick ? <button type="button" onClick={() => onPick(i.url)} aria-label={t("Choisir {name}", { name: i.path })} className="block w-full hover:opacity-80">{view}</button> : <a href={i.url} target="_blank" rel="noopener noreferrer" className="block hover:opacity-80">{view}</a>}
              <div className="flex items-center gap-1 ps-3"><p className="min-w-0 flex-1 truncate py-2.5 text-xs" dir="ltr">{i.path.split("/").pop()}</p>
                {tab === "mine" && !onPick && <button type="button" onClick={() => remove(i)} aria-label={t("Supprimer {name}", { name: i.path })} className="grid size-11 place-items-center text-brick hover:bg-brick-soft"><Trash2 className="size-4" /></button>}</div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Picker({ kind, onPick, onClose }: { kind: Kind; onPick: (url: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), { t } = useI18n();
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} className="pop m-auto max-h-[90dvh] w-[min(1100px,96vw)] overflow-y-auto rounded-2xl bg-white p-6 text-body backdrop:bg-night/70">
      <div className="mb-4 flex items-center justify-between"><h2 className="text-2xl font-bold">{kind === "image" ? t("Choisir une photo") : t("Choisir un fichier")}</h2><button type="button" onClick={() => ref.current?.close()} aria-label={t("Fermer")} className="grid size-11 place-items-center rounded-lg hover:bg-sky"><X /></button></div>
      <Library kind={kind} onPick={(u) => { onPick(u); ref.current?.close(); }} />
    </dialog>
  );
}
