"use client";
import { MailCheck, ShieldCheck, ShieldAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { m } from "@/lib/i18n";
import { mailError, mailer } from "@/lib/mailer";
import { supabase } from "@/lib/supabase";
import { useI18n } from "../providers";
import { db } from "./db";
import { Head, Notice } from "./shell";

export type Access = { ok: boolean; login_code: boolean; mail: boolean; old?: boolean };
/** Asks the database what this session may open. Before the migration there is no second step. */
export function useAccess(user?: string) {
  const [access, setAccess] = useState<Access | null>(null);
  const check = useCallback(async () => {
    if (!user) return;
    const { data, error } = await db().rpc("admin_access");
    if (!error) setAccess(data as Access);
    else if (error.code === "PGRST202") setAccess({ ok: true, login_code: false, mail: false, old: true });
    else setAccess({ ok: false, login_code: true, mail: true });
  }, [user]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request answers
  useEffect(() => { check(); }, [check]);
  return { access, check };
}

/** Sends a code, then checks it. Used to log in and to turn the protection on. */
export function CodeForm({ onDone, auto = false }: { onDone: () => void; auto?: boolean }) {
  const { t, lang } = useI18n();
  const [to, setTo] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), [wait, setWait] = useState(0), [code, setCode] = useState("");
  const started = useRef(false), asked = auto || !!to; // no empty box before a code is on its way
  const send = useCallback(async () => {
    setBusy(true); setError(""); setCode("");
    const r = await mailer("code", { lang });
    setBusy(false);
    if (r.ok) { setTo(String(r.to)); setWait(45); } else setError(mailError(r.error));
  }, [lang]);
  useEffect(() => { if (auto && !started.current) { started.current = true; send(); } }, [auto, send]);
  useEffect(() => { if (!wait) return; const x = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(x); }, [wait]);
  async function confirm(value: string) {
    setBusy(true); setError("");
    const { data, error } = await db().rpc("confirm_login_code", { p_code: value });
    setBusy(false);
    if (data === true) return onDone();
    setCode(""); setError(error ? error.message : m("Ce code n’est pas le bon, ou il n’est plus valable."));
  }
  const submit = (e: FormEvent) => { e.preventDefault(); if (code.length === 6) confirm(code); };
  return (
    <form onSubmit={submit} className="grid gap-4">
      {to && <div role="status" className="rounded-lg bg-sky p-4 text-ink"><p className="font-medium">{t("Un code à 6 chiffres vient d’être envoyé à {email}. Il est valable 10 minutes.", { email: to })}</p><p className="mt-1 text-sm">{t("Rien reçu après une minute ? Regardez dans les courriers indésirables et dans « Tous les messages ».")}</p></div>}
      {asked && <div><label htmlFor="code" className="mb-1.5 block font-medium text-ink">{t("Code reçu par e-mail")}</label>
        <input id="code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} disabled={busy} autoFocus
          onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(v); if (v.length === 6) confirm(v); }} className="field max-w-64 text-center font-display text-3xl font-bold tracking-[0.35em]" /></div>}
      <Notice error={error} />
      <div className="flex flex-wrap gap-3">{asked && <button type="submit" disabled={busy || code.length !== 6} className="btn-blue">{t("Valider")}</button>}
        <button type="button" disabled={busy || wait > 0} onClick={send} className={asked ? "btn-line" : "btn-blue"}>{wait ? t("Renvoyer dans {n} s", { n: wait }) : asked ? t("Renvoyer un code") : t("Recevoir un code")}</button></div>
    </form>
  );
}
export function CodeStep({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  return (
    <div className="tile p-7 sm:p-9"><ShieldCheck className="mb-4 size-10 text-blue" aria-hidden /><h1 className="h2 mb-3">{t("Vérification en deux étapes")}</h1><CodeForm onDone={onDone} auto />
      <button type="button" onClick={() => supabase!.auth.signOut()} className="link mt-5 min-h-11">{t("Se connecter avec un autre compte")}</button></div>
  );
}

const PRESETS = { gmail: { name: "Gmail", host: "smtp.gmail.com", port: 465 }, hostinger: { name: "Hostinger", host: "smtp.hostinger.com", port: 465 }, other: { name: m("Autre"), host: "", port: 465 } };
type Kind = keyof typeof PRESETS;
type Box = { host: string; port: number; user: string; from: string; name: string; reply: string };
export function Security({ access, check }: { access: Access; check: () => void }) {
  const { t } = useI18n();
  const [box, setBox] = useState<Box | null | undefined>(), [kind, setKind] = useState<Kind>("gmail"), [error, setError] = useState(""), [ok, setOk] = useState(""), [busy, setBusy] = useState(false), [saved, setSaved] = useState(0);
  useEffect(() => {
    mailer("status").then((r) => {
      if (!r.ok) setError(mailError(r.error)); else if (!r.store) setError(mailError("store"));
      const b = (r.mail ?? null) as Box | null;
      setBox(b); if (b) setKind(b.host === "smtp.gmail.com" ? "gmail" : b.host === "smtp.hostinger.com" ? "hostinger" : "other");
    });
  }, []);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)), p = PRESETS[kind];
    setBusy(true); setError(""); setOk("");
    const r = await mailer("setup", { ...f, host: kind === "other" ? f.host : p.host, port: Number(kind === "other" ? f.port : p.port), from: kind === "other" ? f.from : f.user });
    setBusy(false);
    if (!r.ok) return setError(mailError(r.error));
    setOk(m("La messagerie est connectée.")); setSaved((n) => n + 1); check();
  }
  const input = (name: string, label: string, props: Record<string, unknown> = {}) => <label className="grid gap-1.5 font-medium text-ink">{label}<input name={name} dir="ltr" className="field font-normal" required {...props} /></label>;
  if (access.old) return <><Head title={t("E-mails et sécurité")} /><Notice error={mailError("database")} /></>;
  return (
    <div className="max-w-3xl">
      <Head title={t("E-mails et sécurité")} />
      <div className={`mb-6 flex items-start gap-4 rounded-2xl p-5 text-ink ${access.login_code ? "bg-sky" : "bg-brick-soft"}`}>{access.login_code ? <ShieldCheck className="size-7 shrink-0 text-blue" aria-hidden /> : <ShieldAlert className="size-7 shrink-0 text-brick" aria-hidden />}
        <p>{access.login_code ? t("La vérification en deux étapes est active : chaque connexion à l’administration demande un code envoyé par e-mail.") : t("La vérification en deux étapes n’est pas encore active. Connectez la messagerie, puis confirmez un premier code.")}</p></div>
      <section className="tile p-5 sm:p-8">
        <h2 className="mb-2 flex items-center gap-3 text-xl font-semibold"><MailCheck className="size-6 text-brick" aria-hidden />{t("Messagerie du site")}</h2>
        <p className="mb-5">{t("Elle envoie les codes de connexion, vos réponses aux visiteurs et les avis de nouveau message.")}</p>
        {box === undefined ? <p role="status">{t("Chargement…")}</p> : (
          <form onSubmit={save} className="grid gap-5" key={box?.user ?? "new"}>
            <div role="group" aria-label={t("Service d’e-mail")} className="flex flex-wrap gap-2">{(Object.keys(PRESETS) as Kind[]).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className="chip">{t(PRESETS[k].name)}</button>)}</div>
            {kind === "gmail" && <p className="rounded-lg bg-paper p-4">{t("Gmail demande un « mot de passe d’application » de 16 lettres, différent de votre mot de passe habituel. La validation en deux étapes de Google doit être active.")} <a className="link" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">{t("Créer ce mot de passe")}</a></p>}
            {kind === "other" && <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">{input("host", t("Serveur d’envoi (SMTP)"), { defaultValue: box?.host })}{input("port", t("Port"), { type: "number", defaultValue: box?.port ?? 465 })}</div>}
            <div className="grid gap-5 sm:grid-cols-2">{input("user", kind === "other" ? t("Identifiant") : t("Adresse e-mail"), { type: kind === "other" ? "text" : "email", defaultValue: box?.user, autoComplete: "off" })}
              {input("pass", kind === "gmail" ? t("Mot de passe d’application") : t("Mot de passe de la messagerie"), { type: "password", autoComplete: "new-password", required: !box, placeholder: box ? t("Inchangé") : undefined })}</div>
            {kind === "other" && input("from", t("Adresse d’expéditeur"), { type: "email", defaultValue: box?.from })}
            <div className="grid gap-5 sm:grid-cols-2">{input("name", t("Nom de l’expéditeur"), { dir: undefined, defaultValue: box?.name ?? "CMCI Bertoua" })}{input("reply", t("Les réponses arrivent à"), { type: "email", required: false, defaultValue: box?.reply, placeholder: t("La même adresse") })}</div>
            <Notice error={error} ok={ok} />
            <div><button type="submit" disabled={busy} className="btn-blue">{busy ? t("Vérification…") : t("Vérifier et enregistrer")}</button></div>
          </form>
        )}
      </section>
      {access.mail && !access.login_code && <section className="tile mt-6 p-5 sm:p-8"><h2 className="mb-4 text-xl font-semibold">{t("Activer la vérification en deux étapes")}</h2><CodeForm key={saved} auto={saved > 0} onDone={() => { setOk(""); check(); window.scrollTo({ top: 0 }); }} /></section>}
    </div>
  );
}
