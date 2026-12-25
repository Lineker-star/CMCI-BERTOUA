"use client";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { m } from "@/lib/i18n";
import { mailer } from "@/lib/mailer";
import { L, useAuth, useI18n, useLive, useRaw, useSettings } from "./providers";

export type Field = {
  name: string; label: string; type?: "text" | "email" | "tel" | "number" | "textarea" | "select" | "checkbox";
  required?: boolean; options?: readonly (string | [value: string, label: string])[]; max?: number; min?: number; half?: boolean; hint?: string; autoComplete?: string;
};

export function FieldInput({ f, value }: { f: Field; value?: string }) {
  const id = useId();
  const { t } = useI18n();
  const p = { id, name: f.name, required: f.required, autoComplete: f.autoComplete, defaultValue: value, "aria-describedby": f.hint ? `${id}-h` : undefined };
  if (f.type === "checkbox") return <label className="flex min-h-11 items-center gap-3 text-ink sm:col-span-2"><input type="checkbox" name={f.name} className="size-5 accent-blue" />{t(f.label)}</label>;
  return (
    <div className={f.half ? "" : "sm:col-span-2"}>
      <label htmlFor={id} className="mb-1.5 block font-medium text-ink">{t(f.label)}{!f.required && <span className="font-normal text-body"> ({t("facultatif")})</span>}</label>
      {f.type === "textarea" ? <textarea {...p} rows={5} maxLength={f.max ?? 3000} className="field" />
        : f.type === "select" ? <select {...p} className="field">{f.options!.map((o) => { const [v, l] = typeof o === "string" ? [o, t(o)] : o; return <option key={v} value={v}>{l}</option>; })}</select>
        : <input {...p} type={f.type ?? "text"} inputMode={f.type === "number" ? "numeric" : undefined} min={f.min} max={f.type === "number" ? f.max : undefined} maxLength={f.type === "number" ? undefined : f.max ?? 120} className="field" />}
      {f.hint && <p id={`${id}-h`} className="mt-1.5 text-sm">{t(f.hint)}</p>}
    </div>
  );
}

/** Never pretends a message was sent: on failure it offers the phone and e-mail. */
function Failure({ text }: { text: string }) {
  const s = useSettings(), { t } = useI18n();
  return (
    <p role="alert" className="rounded-lg border border-brick/40 bg-brick-soft px-4 py-3 text-ink sm:col-span-2">
      {text} {t("Vous pouvez aussi nous écrire directement :")} <a className="link" href={`https://wa.me/${s.whatsapp}`}>WhatsApp</a>, <a className="link" href={`mailto:${s.email}`}>{s.email}</a>
    </p>
  );
}

export function PublicForm({ table, fields, submit, success, defaults }: { table: string; fields: Field[]; submit: string; success: string; defaults?: Record<string, string> }) {
  const { user, profile } = useAuth(), { t } = useI18n();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error" | "off">("idle");
  const known: Record<string, string | null | undefined> = { full_name: profile?.full_name, name: profile?.full_name, phone: profile?.phone, email: user?.email, locality: profile?.locality, ...defaults };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (form.get("website")) return setState("done"); // bot trap
    if (!supabase) return setState("off");
    setState("busy");
    const row: Record<string, unknown> = { user_id: user?.id ?? null };
    for (const f of fields) {
      const v = String(form.get(f.name) ?? "").trim();
      row[f.name] = f.type === "checkbox" ? form.has(f.name) : f.type === "number" ? Number(v) : v || null;
    }
    const { error } = await supabase.from(table).insert(row);
    if (error) console.error(error.message); else mailer("notice");
    setState(error ? "error" : "done");
  }

  if (state === "done") return (
    <div role="status" className="tile photo-in flex flex-col items-start gap-4 p-8">
      <CheckCircle2 className="size-10 text-blue" aria-hidden />
      <div className="text-lg leading-relaxed">{t(success)}</div>
      <button type="button" onClick={() => setState("idle")} className="btn-line">{t("Envoyer une autre demande")}</button>
    </div>
  );
  return (
    <form key={profile?.id ?? "guest"} onSubmit={onSubmit} className="tile grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
      {fields.map((f) => <FieldInput key={f.name} f={f} value={known[f.name] ?? undefined} />)}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="sr-only" />
      {state === "error" && <Failure text={t("L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez.")} />}
      {state === "off" && <Failure text={t("Le formulaire n’est pas encore en service.")} />}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:col-span-2">
        <button type="submit" disabled={state === "busy"} className="btn-brick">{state === "busy" ? t("Envoi…") : t(submit)}</button>
        <p className="text-sm"><L href="/confidentialite/" className="link">{t("Vos données restent confidentielles.")}</L></p>
      </div>
    </form>
  );
}

export function Newsletter() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle"), { t } = useI18n();
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    if (!supabase) return setState("error");
    setState("busy");
    const { error } = await supabase.from("newsletter_subscribers").insert({ email });
    setState(!error || error.code === "23505" ? "done" : "error"); // already subscribed is fine
  }
  if (state === "done") return <p role="status" className="text-lg font-medium text-white">{t("Merci ! Votre adresse est bien enregistrée.")}</p>;
  return (
    <form onSubmit={onSubmit}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="nl" className="sr-only">{t("Votre adresse e-mail")}</label>
        <input id="nl" type="email" name="email" required maxLength={200} autoComplete="email" placeholder={t("Votre adresse e-mail")} className="field flex-1" />
        <button type="submit" disabled={state === "busy"} className="btn-brick">{t("S’abonner")}</button>
      </div>
      {state === "error" && <p role="alert" className="mt-3 text-ember">{t("L’inscription n’a pas abouti. Réessayez plus tard.")}</p>}
    </form>
  );
}

// Option values are stored in French, whatever the visitor's language, so that the office can sort them.
const name = (half = true): Field => ({ name: "full_name", label: m("Nom complet"), required: true, half, autoComplete: "name" });
const phone = (label = m("Téléphone"), required = true): Field => ({ name: "phone", label, type: "tel", required, half: true, max: 40, autoComplete: "tel" });
const email = (required = false, half = true): Field => ({ name: "email", label: m("E-mail"), type: "email", required, half, max: 200, autoComplete: "email" });
const INTERESTS = [m("Visiter l’église"), m("Devenir membre"), m("Accepter Jésus-Christ"), m("Être baptisé"), m("Servir dans un département"), m("Ouvrir un centre dans ma localité")];
const PRESET: Record<string, string> = { departement: INTERESTS[4], centre: INTERESTS[5] };

export const FORMS: Record<string, { table: string; submit: string; success: string; fields: Field[] }> = {
  contact: { table: "contact_messages", submit: m("Envoyer le message"), success: m("Votre message est bien arrivé au bureau du QG. Merci !"), fields: [
    { name: "first_name", label: m("Prénom"), required: true, half: true, max: 80, autoComplete: "given-name" }, { name: "last_name", label: m("Nom"), half: true, max: 80, autoComplete: "family-name" }, email(true), phone(undefined, false),
    { name: "locality", label: m("Localité"), half: true }, { name: "recipient", label: m("Destinataire"), type: "select", required: true, half: true, options: [m("Bureau du Pasteur Résident"), m("Département Missionnaire"), m("Médias & Communication"), m("Administration"), m("Autres")] },
    { name: "message", label: m("Votre message"), type: "textarea", required: true, max: 5000 }] },
  prayer: { table: "prayer_requests", submit: m("Confier ma demande"), success: m("Votre demande est bien reçue. Nous la portons dans la prière."), fields: [
    { name: "subject", label: m("Sujet"), type: "select", required: true, options: [m("Santé"), m("Famille"), m("Travail et études"), m("Vie spirituelle"), m("Délivrance"), m("Action de grâce"), m("Autre")] },
    { name: "message", label: m("Votre demande"), type: "textarea", required: true, max: 5000 }, { name: "name", label: m("Votre nom"), half: true, autoComplete: "name" }, { name: "contact", label: m("Téléphone ou e-mail"), half: true, max: 200 },
    { name: "wants_contact", label: m("Je souhaite être contacté"), type: "checkbox" }] },
  donation: { table: "donations", submit: m("Enregistrer mon intention"), success: m("Merci pour votre générosité. Le bureau du QG vous contactera au numéro indiqué."), fields: [
    { name: "amount_xaf", label: m("Montant en FCFA"), type: "number", required: true, min: 100, max: 100000000, half: true }, { name: "purpose", label: m("Pour"), type: "select", required: true, half: true, options: [m("Offrande"), m("Dîme"), m("Missions"), m("Construction de la Mega Église"), m("Œuvres de miséricorde")] },
    name(), phone(), email(false, false), { name: "message", label: m("Un mot"), type: "textarea", max: 2000 }] },
  join: { table: "join_requests", submit: m("Envoyer"), success: m("Merci ! Un membre de l’équipe vous contactera. En attendant, vous êtes le bienvenu à nos programmes."), fields: [
    name(), phone(m("Téléphone ou WhatsApp")), email(), { name: "locality", label: m("Localité"), half: true }, { name: "interest", label: m("Je souhaite"), type: "select", required: true, options: INTERESTS },
    { name: "centre", label: m("Centre le plus proche"), type: "select", required: true, options: [] }, { name: "message", label: m("Un mot pour nous"), type: "textarea" }] },
};

export function SiteForm({ kind }: { kind: string }) {
  const form = FORMS[kind] ?? FORMS.contact;
  return form === FORMS.join ? <JoinForm /> : <PublicForm table={form.table} submit={form.submit} success={form.success} fields={form.fields} />;
}
function JoinForm() {
  const { t, lang } = useI18n(), form = FORMS.join;
  const french = new Map(useRaw("centres").map((c) => [c.slug, c.name]));
  const centres = useLive("centres").map((c): [string, string] => [french.get(c.slug) ?? c.name, c.name]).sort((a, b) => a[1].localeCompare(b[1], lang));
  const [interest, setInterest] = useState(INTERESTS[0]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the query string is unknown at build time
  useEffect(() => { const k = new URLSearchParams(location.search).get("souhait"); if (k && PRESET[k]) setInterest(PRESET[k]); }, []);
  return <PublicForm key={interest} table={form.table} submit={form.submit} success={form.success} defaults={{ interest }}
    fields={form.fields.map((f) => (f.name === "centre" ? { ...f, options: [["Je ne sais pas encore", t("Je ne sais pas encore")], ...centres] } : f))} />;
}
