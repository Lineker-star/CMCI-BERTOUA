"use client";
import { Download, Trash2 } from "lucide-react";
import { useState } from "react";
import { download, formatDate, matches, toCsv } from "@/lib/utils";
import { SearchBox } from "../filters";
import { useI18n, type Profile, type Role } from "../providers";
import { Empty } from "../ui";
import type { Inbox, Row } from "./config";
import { db, errorText, useRows, type DbError } from "./db";
import { iconBtn } from "./fields";
import { ReplyBox, type Sent } from "./reply";
import { Head, Notice } from "./shell";

const STORED = new Set(["recipient", "interest", "purpose"]); // chosen from a list, kept in French
export function InboxView({ box }: { box: Inbox }) {
  const { t, lang } = useI18n();
  const { rows, error, setError, load } = useRows<Row>(box.table, "created_at", false);
  const replies = useRows<Sent>("message_replies", "created_at", true);
  const [status, setStatus] = useState(""), [q, setQ] = useState("");
  const shown = rows?.filter((r) => (!status || r.status === status) && matches(q, box.heading(r, t, lang), ...box.columns.map(([k]) => String(r[k] ?? "")), String(r.full_name ?? "")));
  const act = async (query: PromiseLike<{ error: DbError | null }>) => { const { error } = await query; if (error) setError(errorText(error)); else load(); };
  const show = (k: string, v: unknown) => k === "email" ? <a className="link" href={`mailto:${v}`}>{String(v)}</a> : k === "phone" ? <a className="link" href={`tel:${v}`}><bdi dir="ltr">{String(v)}</bdi></a> : v === true ? t("Oui") : STORED.has(k) ? t(String(v)) : String(v);
  return (
    <div className="max-w-5xl">
      <Head title={t(box.title)}><button type="button" disabled={!shown?.length} className="btn-line" onClick={() => download(`${box.table}.csv`, toCsv(shown!.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== "id" && k !== "user_id")))), "text/csv")}><Download className="size-5" aria-hidden />{t("Exporter")}</button></Head>
      <div className="flex flex-wrap gap-3"><SearchBox value={q} onChange={setQ} placeholder={t("Rechercher")} />
        {box.status && <select aria-label={t("Statut")} value={status} onChange={(e) => setStatus(e.target.value)} className="field w-auto"><option value="">{t("Tous les statuts")}</option>{Object.entries(box.status).map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select>}</div>
      <Notice error={error} />
      {!rows && !error && <p role="status" className="mt-6">{t("Chargement…")}</p>}
      {shown && !shown.length && <div className="mt-6"><Empty>{t("Rien à afficher.")}</Empty></div>}
      <ul className="mt-6 space-y-4">
        {shown?.map((r) => (
          <li key={r.id} className="tile p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-lg font-semibold">{box.heading(r, t, lang)}</h2><p className="text-sm">{formatDate(String(r.created_at), lang, { dateStyle: "long", timeStyle: "short", timeZone: undefined })}</p></div>
              <div className="flex gap-2">
                {box.status && <select aria-label={t("Changer le statut")} value={String(r.status)} onChange={(e) => act(db().from(box.table).update({ status: e.target.value }).eq("id", r.id))} className="field w-auto">{Object.entries(box.status).map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select>}
                <button type="button" aria-label={t("Supprimer")} onClick={() => { if (confirm(t("Supprimer définitivement cette entrée ?"))) act(db().from(box.table).delete().eq("id", r.id)); }} className={`${iconBtn} text-brick hover:bg-brick-soft`}><Trash2 className="size-5" /></button>
              </div>
            </div>
            <dl className="mt-3 space-y-1.5">{box.columns.filter(([k]) => r[k]).map(([k, l]) => <div key={k} className="sm:flex sm:gap-3"><dt className="shrink-0 text-sm sm:w-40 sm:pt-0.5">{t(l)}</dt><dd className="whitespace-pre-line break-words text-ink">{show(k, r[k])}</dd></div>)}</dl>
            {box.status && <ReplyBox table={box.table} row={r} sent={(replies.rows ?? []).filter((x) => x.row_id === r.id && x.table_name === box.table)} onSent={() => { replies.load(); load(); }} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Users({ me }: { me: Profile }) {
  const { t } = useI18n();
  const { rows, error, setError, load } = useRows<Profile>("profiles", "created_at", false);
  const [q, setQ] = useState("");
  async function change(id: string, role: Role) { const { error } = await db().rpc("set_user_role", { target: id, new_role: role }); if (error) setError(errorText(error)); else load(); }
  return (
    <div className="max-w-4xl">
      <Head title={t("Comptes et rôles")} />
      <p className="mb-6">{t("Un éditeur gère le contenu du site. Un administrateur voit aussi les demandes reçues et attribue les rôles.")}</p>
      <SearchBox value={q} onChange={setQ} placeholder={t("Rechercher un compte")} />
      <Notice error={error} />
      <ul className="tile mt-6 divide-y divide-line empty:hidden">
        {rows?.filter((p) => matches(q, p.full_name, p.email)).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0"><p className="font-medium text-ink">{p.full_name || t("Sans nom")}</p><p className="truncate text-sm">{p.email}</p></div>
            <select aria-label={t("Rôle de {name}", { name: p.email ?? "" })} value={p.role} disabled={p.id === me.id} onChange={(e) => change(p.id, e.target.value as Role)} className="field w-auto"><option value="member">{t("Membre")}</option><option value="editor">{t("Éditeur")}</option><option value="admin">{t("Administrateur")}</option></select>
          </li>
        ))}
      </ul>
    </div>
  );
}
