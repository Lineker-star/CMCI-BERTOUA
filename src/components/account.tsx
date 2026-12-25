"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { comma, formatDate, loginEmail } from "@/lib/utils";
import { FieldInput } from "./forms";
import { m as mark, type T } from "@/lib/i18n";
import { L, useAuth, useI18n } from "./providers";
import { Empty } from "./ui";

export function Offline() {
  const { t } = useI18n();
  return <Empty>{t("L’espace membre n’est pas encore en service. Il s’ouvrira dès que la base de données sera connectée.")}</Empty>;
}

const MESSAGES: [RegExp, string][] = [
  [/invalid login/i, mark("E-mail ou mot de passe incorrect.")], [/not confirmed/i, mark("Confirmez d’abord votre adresse : ouvrez le lien reçu par e-mail.")],
  [/already registered/i, mark("Un compte existe déjà avec cet e-mail.")], [/password/i, mark("Choisissez un mot de passe plus solide, d’au moins 8 caractères.")], [/rate|seconds/i, mark("Trop d’essais. Patientez une minute, puis réessayez.")],
];
const explain = (m: string) => MESSAGES.find(([r]) => r.test(m))?.[1] ?? mark("L’opération n’a pas abouti. Réessayez.");

type Mode = "login" | "signup" | "forgot" | "reset";
const TEXT: Record<Mode, [title: string, button: string]> = {
  login: [mark("Se connecter"), mark("Se connecter")], signup: [mark("Créer un compte"), mark("Créer mon compte")], forgot: [mark("Mot de passe oublié"), mark("Recevoir le lien")], reset: [mark("Nouveau mot de passe"), mark("Enregistrer")],
};

export function AuthForm({ after = "/espace/" }: { after?: string }) {
  const router = useRouter(), { t, to } = useI18n();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((e) => e === "PASSWORD_RECOVERY" && setMode("reset"));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (user && mode !== "reset" && !new URLSearchParams(location.search).has("reset")) router.replace(to(after));
  }, [user, mode, router, to, after]);

  if (!supabase) return <Offline />;
  const auth = supabase.auth;
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), email = loginEmail(String(f.get("email") ?? "")), password = String(f.get("password") ?? "");
    setBusy(true); setMsg(null);
    if (mode === "login") {
      const { error } = await auth.signInWithPassword({ email, password });
      if (error) setMsg({ ok: false, text: explain(error.message) });
    } else if (mode === "signup") {
      const { data, error } = await auth.signUp({ email, password, options: { data: { full_name: String(f.get("full_name")).trim() }, emailRedirectTo: `${location.origin}${to("/espace/")}` } });
      if (error) setMsg({ ok: false, text: explain(error.message) });
      else if (!data.session) setMsg({ ok: true, text: mark("Compte créé. Ouvrez le lien envoyé à votre adresse e-mail pour l’activer.") });
    } else if (mode === "forgot") {
      const { error } = await auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}${to("/connexion/")}?reset=1` });
      setMsg(error ? { ok: false, text: explain(error.message) } : { ok: true, text: mark("Si un compte existe avec cet e-mail, un lien vient de lui être envoyé.") });
    } else {
      const { error } = await auth.updateUser({ password });
      if (error) setMsg({ ok: false, text: explain(error.message) }); else router.replace(to("/espace/"));
    }
    setBusy(false);
  }
  const swap = (m: Mode, text: string) => <button type="button" className="link min-h-11" onClick={() => { setMode(m); setMsg(null); }}>{t(text)}</button>;
  return (
    <div className="tile p-7 sm:p-9">
      <h1 className="h2">{t(TEXT[mode][0])}</h1>
      <form onSubmit={onSubmit} className="mt-6 grid gap-5" key={mode}>
        {mode === "signup" && <FieldInput f={{ name: "full_name", label: mark("Nom complet"), required: true, autoComplete: "name" }} />}
        {mode === "login" && <FieldInput f={{ name: "email", label: mark("E-mail ou identifiant"), required: true, autoComplete: "username", max: 200 }} />}
        {(mode === "signup" || mode === "forgot") && <FieldInput f={{ name: "email", label: mark("E-mail"), type: "email", required: true, autoComplete: "email", max: 200 }} />}
        {mode !== "forgot" && (
          <div>
            <label htmlFor="pw" className="mb-1.5 block font-medium text-ink">{t("Mot de passe")}</label>
            <input id="pw" name="password" type="password" required minLength={mode === "login" ? undefined : 8} autoComplete={mode === "login" ? "current-password" : "new-password"} className="field" />
            {mode !== "login" && <p className="mt-1.5 text-sm">{t("Au moins 8 caractères.")}</p>}
          </div>
        )}
        {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-lg px-4 py-3 text-ink ${msg.ok ? "bg-sky" : "bg-brick-soft"}`}>{t(msg.text)}</p>}
        <button type="submit" disabled={busy} className="btn-blue">{t(TEXT[mode][1])}</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-x-6">
        {mode !== "login" && swap("login", mark("J’ai déjà un compte"))}
        {mode === "login" && <>{swap("signup", mark("Créer un compte"))}{swap("forgot", mark("Mot de passe oublié"))}</>}
      </div>
    </div>
  );
}

type Row = { id: string; created_at: string; status: string; [k: string]: unknown };
const STATUS: Record<string, string> = { nouveau: mark("Reçue"), en_cours: mark("En cours"), traite: mark("Traitée"), archive: mark("Classée"), promesse: mark("Promesse enregistrée"), confirme: mark("Confirmé"), annule: mark("Annulé") };
const LISTS = [
  { table: "donations", title: mark("Mes dons"), empty: mark("Aucun don enregistré."), href: "/dons/", cta: mark("Soutenir l’œuvre"), line: (r: Row, t: T) => `${Number(r.amount_xaf).toLocaleString("fr-FR")} FCFA, ${t(String(r.purpose))}` },
  { table: "prayer_requests", title: mark("Mes demandes de prière"), empty: mark("Aucune demande envoyée."), href: "/priere/", cta: mark("Demander la prière"), line: (r: Row, t: T) => `${t(String(r.subject))} : ${r.message}` },
  { table: "join_requests", title: mark("Mes demandes pour rejoindre"), empty: mark("Aucune demande envoyée."), href: "/nous-rejoindre/", cta: mark("Nous rejoindre"), line: (r: Row, t: T) => t(String(r.interest)) },
];

export function MemberSpace() {
  const router = useRouter(), { t, to, lang } = useI18n();
  const { user, profile, loading, refresh } = useAuth();
  const [data, setData] = useState<Record<string, Row[]>>({});
  const [saved, setSaved] = useState<"" | "ok" | "ko">("");
  useEffect(() => { if (supabase && !loading && !user) router.replace(to("/connexion/")); }, [loading, user, router, to]);
  useEffect(() => {
    if (!supabase || !user) return;
    const db = supabase;
    for (const l of LISTS) db.from(l.table).select("*").eq("user_id", user.id).order("created_at", { ascending: false }).then(({ data }) => setData((d) => ({ ...d, [l.table]: (data ?? []) as Row[] })));
  }, [user]);
  if (!supabase) return <Offline />;
  if (loading || !user) return <p role="status">{t("Chargement…")}</p>;
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k)).trim() || null;
    const { error } = await supabase!.from("profiles").update({ full_name: v("full_name"), phone: v("phone"), locality: v("locality") }).eq("id", user!.id);
    setSaved(error ? "ko" : "ok"); refresh();
  }
  return (
    <div>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="h2">{t("Bonjour")}{profile?.full_name ? ` ${profile.full_name}` : ""}</h1><p className="mt-2">{user.email}</p></div>
        <div className="flex gap-3">
          {profile && profile.role !== "member" && <L href="/admin/" className="btn-blue">{t("Administration")}</L>}
          <button type="button" className="btn-line" onClick={() => supabase!.auth.signOut()}>{t("Se déconnecter")}</button>
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form key={profile?.id} onSubmit={save} className="tile grid gap-5 p-6">
          <h2 className="text-xl font-semibold">{t("Mes informations")}</h2>
          <FieldInput f={{ name: "full_name", label: mark("Nom complet"), autoComplete: "name" }} value={profile?.full_name ?? ""} />
          <FieldInput f={{ name: "phone", label: mark("Téléphone"), type: "tel", max: 40, autoComplete: "tel" }} value={profile?.phone ?? ""} />
          <FieldInput f={{ name: "locality", label: mark("Localité") }} value={profile?.locality ?? ""} />
          <div className="flex items-center gap-4"><button className="btn-blue">{t("Enregistrer")}</button><span role="status">{saved === "ok" ? t("Enregistré.") : saved === "ko" ? t("Échec de l’enregistrement.") : ""}</span></div>
        </form>
        {LISTS.map((l) => (
          <section key={l.table} className="tile p-6">
            <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">{t(l.title)}</h2><L href={l.href} className="link">{t(l.cta)}</L></div>
            {data[l.table]?.length ? (
              <ul className="mt-3 divide-y divide-line">{data[l.table].map((r) => <li key={r.id} className="py-3"><p className="line-clamp-2 text-ink">{l.line(r, t)}</p><p className="text-sm">{formatDate(r.created_at, lang)}{comma(lang)}{t(STATUS[r.status] ?? r.status)}</p></li>)}</ul>
            ) : <p className="mt-3">{t(l.empty)}</p>}
          </section>
        ))}
      </div>
    </div>
  );
}
