"use client";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { download, matches, slugify, toCsv, youtubeId } from "@/lib/utils";
import { Offline } from "../account";
import { SearchBox } from "../filters";
import { useAuth, type Profile, type Role } from "../providers";
import { Empty } from "../ui";
import { INBOXES, RESOURCES, type AdminField, type Inbox, type Resource } from "./config";

type Row = Record<string, unknown> & { id: string };
const db = () => supabase!;
const errorText = (e: { code?: string; message: string }) =>
  e.code === "23505" ? "Un élément porte déjà ce nom." : e.code === "42501" ? "Vous n’avez pas le droit de faire cette action." : e.code === "23514" ? "Une valeur n’est pas valide." : e.message;

function useRows(table: string, col: string, ascending: boolean) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await db().from(table).select("*").order(col, { ascending }).limit(1000);
    if (error) setError(errorText(error)); else { setRows(data as Row[]); setError(""); }
  }, [table, col, ascending]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request answers
  useEffect(() => { load(); }, [load]);
  return { rows, error, setError, load };
}

export function Admin() {
  const { user, profile, loading } = useAuth();
  const [tab, setTab] = useState("home");
  if (!supabase) return <Offline />;
  if (loading) return <p role="status">Chargement…</p>;
  if (!user) return <Empty>Cette page est réservée à l’équipe. <Link href="/connexion/" className="link">Se connecter</Link></Empty>;
  if (!profile || profile.role === "member") return <Empty>Votre compte n’a pas accès à l’administration. Demandez à un administrateur de vous attribuer un rôle.</Empty>;
  const admin = profile.role === "admin";
  const groups: [string, { id: string; title: string }[]][] = [["", [{ id: "home", title: "Tableau de bord" }]]];
  if (admin) groups.push(["Demandes reçues", INBOXES.map((i) => ({ id: i.table, title: i.title }))]);
  groups.push(["Contenu du site", RESOURCES.map((r) => ({ id: r.table, title: r.title }))]);
  if (admin) groups.push(["Équipe", [{ id: "users", title: "Comptes et rôles" }]]);
  const resource = RESOURCES.find((r) => r.table === tab), box = INBOXES.find((i) => i.table === tab);
  return (
    <div className="grid gap-8 lg:grid-cols-[230px_1fr]">
      <nav aria-label="Administration">
        <label className="lg:hidden"><span className="mb-1.5 block font-medium text-ink">Section</span>
          <select className="field" value={tab} onChange={(e) => setTab(e.target.value)}>{groups.flatMap(([, items]) => items).map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}</select>
        </label>
        <div className="hidden space-y-6 lg:block">
          {groups.map(([name, items]) => (
            <div key={name}>{name && <p className="mb-1 px-3 text-sm">{name}</p>}
              {items.map((i) => <button key={i.id} type="button" onClick={() => setTab(i.id)} aria-current={tab === i.id ? "page" : undefined} className="block w-full rounded-lg px-3 py-2 text-left font-medium text-ink hover:bg-sky aria-[current=page]:bg-blue aria-[current=page]:text-white">{i.title}</button>)}
            </div>
          ))}
        </div>
      </nav>
      <div className="min-w-0">
        {tab === "home" && <Dashboard admin={admin} open={setTab} />}
        {resource && <ResourceEditor key={tab} r={resource} />}
        {box && <InboxView key={tab} box={box} />}
        {tab === "users" && <Users me={profile} />}
      </div>
    </div>
  );
}

function Dashboard({ admin, open }: { admin: boolean; open: (t: string) => void }) {
  const [n, setN] = useState<Record<string, number>>({});
  useEffect(() => {
    const count = async (table: string, status?: string) => {
      let q = db().from(table).select("id", { count: "exact", head: true });
      if (status) q = q.eq("status", status);
      const { count } = await q;
      setN((o) => ({ ...o, [table]: count ?? 0 }));
    };
    if (admin) for (const i of INBOXES) count(i.table, i.status && Object.keys(i.status)[0]);
    for (const r of RESOURCES) if (!r.fixed) count(r.table);
  }, [admin]);
  const tile = (id: string, title: string, note: string) => (
    <button key={id} type="button" onClick={() => open(id)} className="tile p-5 text-left hover:border-blue">
      <span className="block font-display text-3xl font-bold text-ink">{n[id] ?? "…"}</span><span className="block font-medium text-ink">{title}</span><span className="text-sm">{note}</span>
    </button>
  );
  return (
    <div>
      <h1 className="h2 mb-6">Tableau de bord</h1>
      {admin && <><h2 className="mb-3 text-xl font-semibold">À traiter</h2><div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{INBOXES.map((i) => tile(i.table, i.title, i.status ? "en attente" : "au total"))}</div></>}
      <h2 className="mb-3 text-xl font-semibold">Contenu</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{RESOURCES.filter((r) => !r.fixed).map((r) => tile(r.table, r.title, "au total"))}</div>
    </div>
  );
}

function ResourceEditor({ r }: { r: Resource }) {
  const { rows, error, setError, load } = useRows(r.table, ...r.order);
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Row | "new" | null>(null);
  if (edit) return <Editor r={r} row={edit === "new" ? null : edit} close={(changed) => { setEdit(null); if (changed) load(); }} />;
  async function remove(row: Row) {
    if (!confirm(`Supprimer définitivement « ${row[r.primary]} » ?`)) return;
    const { error } = await db().from(r.table).delete().eq("id", row.id);
    if (error) setError(errorText(error)); else load();
  }
  const shown = rows?.filter((x) => matches(q, String(x[r.primary]), r.secondary(x)));
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h1 className="h2">{r.title}</h1>{!r.fixed && <button type="button" onClick={() => setEdit("new")} className="btn-brick"><Plus className="size-5" aria-hidden />Ajouter</button>}</div>
      <SearchBox value={q} onChange={setQ} placeholder={`Rechercher (${r.title.toLowerCase()})`} />
      {error && <p role="alert" className="mt-4 rounded-lg bg-brick-soft px-4 py-3 text-ink">{error}</p>}
      {!rows && !error && <p role="status" className="mt-6">Chargement…</p>}
      {shown && !shown.length && <div className="mt-6"><Empty>Rien à afficher.</Empty></div>}
      <ul className="tile mt-6 divide-y divide-line empty:hidden">
        {shown?.map((x) => (
          <li key={x.id} className="flex items-center gap-4 p-3 sm:px-5">
            {typeof x.image_url === "string" && x.image_url && <img src={x.image_url} alt="" loading="lazy" className="hidden size-14 shrink-0 rounded-lg object-cover sm:block" />}
            <div className="min-w-0 flex-1"><p className="truncate font-medium text-ink">{String(x[r.primary])}</p><p className="truncate text-sm">{r.secondary(x)}{x.is_published === false && ", masqué"}</p></div>
            <button type="button" onClick={() => setEdit(x)} aria-label={`Modifier ${x[r.primary]}`} className="grid size-11 place-items-center rounded-lg text-blue hover:bg-sky"><Pencil className="size-5" /></button>
            {!r.fixed && <button type="button" onClick={() => remove(x)} aria-label={`Supprimer ${x[r.primary]}`} className="grid size-11 place-items-center rounded-lg text-brick hover:bg-brick-soft"><Trash2 className="size-5" /></button>}
          </li>
        ))}
      </ul>
    </div>
  );
}

const localDate = (iso: string) => new Date(Date.parse(iso) - new Date(iso).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

function Editor({ r, row, close }: { r: Resource; row: Row | null; close: (changed: boolean) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values: Record<string, unknown> = {};
    for (const f of r.fields) {
      const v = String(form.get(f.name) ?? "").trim();
      if (f.type === "bool") values[f.name] = form.has(f.name);
      else if (f.type === "number" || f.name === "day_of_week") values[f.name] = v === "" ? f.fallback ?? null : Number(v);
      else if (f.type === "datetime") values[f.name] = v ? new Date(v).toISOString() : null;
      else if (f.type === "youtube") {
        values[f.name] = v ? youtubeId(v) : null;
        if (v && !values[f.name]) return setError("Ce lien YouTube n’est pas reconnu.");
      } else values[f.name] = v || (f.name === "value" ? "" : null);
      if (f.required && (values[f.name] === null || values[f.name] === "")) return setError(`Le champ « ${f.label} » est obligatoire.`);
    }
    setBusy(true); setError("");
    if (!row) {
      const base = slugify(String(values[r.primary])) || r.table;
      const { data } = await db().from(r.table).select("slug").like("slug", `${base}%`);
      const taken = new Set(data?.map((d) => d.slug));
      let slug = base;
      for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
      values.slug = slug;
    }
    // .select() makes a refusal by the security rules visible (0 row) instead of silent.
    const { data, error } = row ? await db().from(r.table).update(values).eq("id", row.id).select("id") : await db().from(r.table).insert(values).select("id");
    setBusy(false);
    if (error) return setError(errorText(error));
    if (!data?.length) return setError("Rien n’a été enregistré : votre rôle ne le permet pas.");
    if (values.is_featured) await db().from(r.table).update({ is_featured: false }).neq("id", data[0].id).eq("is_featured", true);
    close(true);
  }
  return (
    <form onSubmit={save}>
      <h1 className="h2 mb-6">{row ? String(row[r.primary]) : `Nouveau : ${r.one}`}</h1>
      <div className="tile grid gap-5 p-6 sm:p-8">
        {r.fields.map((f) => <Control key={f.name} f={f} value={row ? row[f.name] : f.fallback} />)}
        {error && <p role="alert" className="rounded-lg bg-brick-soft px-4 py-3 text-ink">{error}</p>}
        <div className="flex gap-3"><button disabled={busy} className="btn-blue">{busy ? "Enregistrement…" : "Enregistrer"}</button><button type="button" onClick={() => close(false)} className="btn-line">Annuler</button></div>
      </div>
    </form>
  );
}

function Control({ f, value }: { f: AdminField; value: unknown }) {
  const [url, setUrl] = useState(typeof value === "string" ? value : "");
  const [state, setState] = useState("");
  const id = `f-${f.name}`, v = value == null ? "" : String(value);
  if (f.type === "bool") return <label className="flex min-h-11 items-center gap-3 font-medium text-ink"><input type="checkbox" name={f.name} defaultChecked={!!value} className="size-5 accent-blue" />{f.label}</label>;
  async function upload(file?: File) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return setState("Fichier trop lourd (10 Mo au maximum).");
    setState("Envoi du fichier…");
    try {
      const body = f.type === "image" ? await shrink(file) : file;
      const ext = f.type === "image" ? "webp" : file.name.split(".").pop()!.toLowerCase();
      const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
      const { error } = await db().storage.from("media").upload(path, body, { contentType: body.type, cacheControl: "31536000" });
      if (error) return setState(`Échec : ${error.message}`);
      setUrl(db().storage.from("media").getPublicUrl(path).data.publicUrl);
      setState("Fichier ajouté. Pensez à enregistrer.");
    } catch { setState("Ce fichier n’a pas pu être lu."); }
  }
  const p = { id, name: f.name, className: "field", "aria-describedby": f.hint ? `${id}-h` : undefined };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium text-ink">{f.label}{f.required && " *"}</label>
      {f.type === "textarea" ? <textarea {...p} rows={f.name === "body" ? 16 : 4} defaultValue={v} />
        : f.type === "select" ? <select {...p} defaultValue={v || undefined}>{Object.entries(f.options!).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        : f.type === "image" || f.type === "file" ? (
          <div className="flex flex-wrap items-center gap-4">
            {f.type === "image" && url && <img src={url} alt="Aperçu" className="h-24 rounded-lg object-cover" />}
            <div className="min-w-0 flex-1 space-y-2">
              <input {...p} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Lien, ou choisissez un fichier ci-dessous" />
              <input type="file" aria-label={`Fichier : ${f.label}`} accept={f.type === "image" ? "image/jpeg,image/png,image/webp" : ".pdf,.mp3"} onChange={(e) => upload(e.target.files?.[0])} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-sky file:px-4 file:py-2.5 file:font-semibold file:text-blue" />
              <p role="status" className="text-sm">{state}</p>
            </div>
          </div>
        ) : <input {...p} type={{ number: "number", date: "date", time: "time", datetime: "datetime-local" }[f.type as string] ?? "text"} step={f.step} defaultValue={f.type === "time" ? v.slice(0, 5) : f.type === "datetime" && v ? localDate(v) : v} />}
      {f.hint && <p id={`${id}-h`} className="mt-1.5 text-sm">{f.hint}</p>}
    </div>
  );
}

/** Phone photos weigh several MB: resize them in the browser before upload. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("encode"))), "image/webp", 0.8));
}

function InboxView({ box }: { box: Inbox }) {
  const { rows, error, setError, load } = useRows(box.table, "created_at", false);
  const [status, setStatus] = useState("");
  const shown = rows?.filter((r) => !status || r.status === status);
  async function act(q: PromiseLike<{ error: { code?: string; message: string } | null }>) {
    const { error } = await q;
    if (error) setError(errorText(error)); else load();
  }
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="h2">{box.title}</h1>
        <div className="flex gap-3">
          {box.status && <select aria-label="Statut" value={status} onChange={(e) => setStatus(e.target.value)} className="field w-auto"><option value="">Tous les statuts</option>{Object.entries(box.status).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}
          <button type="button" disabled={!shown?.length} className="btn-line" onClick={() => download(`${box.table}.csv`, toCsv(shown!.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== "id" && k !== "user_id")))), "text/csv")}><Download className="size-5" aria-hidden />Exporter</button>
        </div>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-brick-soft px-4 py-3 text-ink">{error}</p>}
      {!rows && !error && <p role="status">Chargement…</p>}
      {shown && !shown.length && <Empty>Rien à afficher.</Empty>}
      <ul className="space-y-4">
        {shown?.map((r) => (
          <li key={r.id} className="tile p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-lg font-semibold">{box.heading(r)}</h2><p className="text-sm">{new Date(String(r.created_at)).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}</p></div>
              <div className="flex gap-2">
                {box.status && <select aria-label="Changer le statut" value={String(r.status)} onChange={(e) => act(db().from(box.table).update({ status: e.target.value }).eq("id", r.id))} className="field w-auto">{Object.entries(box.status).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}
                <button type="button" aria-label="Supprimer" onClick={() => confirm("Supprimer définitivement cette entrée ?") && act(db().from(box.table).delete().eq("id", r.id))} className="grid size-11 place-items-center rounded-lg text-brick hover:bg-brick-soft"><Trash2 className="size-5" /></button>
              </div>
            </div>
            <dl className="mt-3 space-y-1.5">
              {box.columns.filter(([k]) => r[k]).map(([k, l]) => <div key={k} className="sm:flex sm:gap-3"><dt className="shrink-0 text-sm sm:w-40 sm:pt-0.5">{l}</dt><dd className="whitespace-pre-line break-words text-ink">{k === "email" ? <a className="link" href={`mailto:${r[k]}`}>{String(r[k])}</a> : k === "phone" ? <a className="link" href={`tel:${r[k]}`}>{String(r[k])}</a> : r[k] === true ? "Oui" : String(r[k])}</dd></div>)}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Users({ me }: { me: Profile }) {
  const { rows, error, setError, load } = useRows("profiles", "created_at", false);
  const [q, setQ] = useState("");
  async function change(id: string, role: Role) {
    const { error } = await db().rpc("set_user_role", { target: id, new_role: role });
    if (error) setError(errorText(error)); else load();
  }
  return (
    <div>
      <h1 className="h2 mb-2">Comptes et rôles</h1>
      <p className="mb-6">Un éditeur gère le contenu du site. Un administrateur voit aussi les demandes reçues et attribue les rôles.</p>
      <SearchBox value={q} onChange={setQ} placeholder="Rechercher un compte" />
      {error && <p role="alert" className="mt-4 rounded-lg bg-brick-soft px-4 py-3 text-ink">{error}</p>}
      <ul className="tile mt-6 divide-y divide-line empty:hidden">
        {(rows as unknown as Profile[] | null)?.filter((p) => matches(q, p.full_name, p.email)).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0"><p className="font-medium text-ink">{p.full_name || "Sans nom"}</p><p className="truncate text-sm">{p.email}</p></div>
            <select aria-label={`Rôle de ${p.email}`} value={p.role} disabled={p.id === me.id} onChange={(e) => change(p.id, e.target.value as Role)} className="field w-auto"><option value="member">Membre</option><option value="editor">Éditeur</option><option value="admin">Administrateur</option></select>
          </li>
        ))}
      </ul>
    </div>
  );
}
