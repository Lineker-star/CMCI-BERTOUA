"use client";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth, useSettings } from "./providers";

export type Field = {
  name: string; label: string; type?: "text" | "email" | "tel" | "number" | "textarea" | "select" | "checkbox";
  required?: boolean; options?: readonly string[]; max?: number; min?: number; half?: boolean; hint?: string; autoComplete?: string;
};

export function FieldInput({ f, value }: { f: Field; value?: string }) {
  const id = useId();
  const p = { id, name: f.name, required: f.required, autoComplete: f.autoComplete, defaultValue: value, "aria-describedby": f.hint ? `${id}-h` : undefined };
  if (f.type === "checkbox") return <label className="flex min-h-11 items-center gap-3 text-ink sm:col-span-2"><input type="checkbox" name={f.name} className="size-5 accent-blue" />{f.label}</label>;
  return (
    <div className={f.half ? "" : "sm:col-span-2"}>
      <label htmlFor={id} className="mb-1.5 block font-medium text-ink">{f.label}{!f.required && <span className="font-normal text-body"> (facultatif)</span>}</label>
      {f.type === "textarea" ? <textarea {...p} rows={5} maxLength={f.max ?? 3000} className="field" />
        : f.type === "select" ? <select {...p} className="field">{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
        : <input {...p} type={f.type ?? "text"} inputMode={f.type === "number" ? "numeric" : undefined} min={f.min} max={f.type === "number" ? f.max : undefined} maxLength={f.type === "number" ? undefined : f.max ?? 120} className="field" />}
      {f.hint && <p id={`${id}-h`} className="mt-1.5 text-sm">{f.hint}</p>}
    </div>
  );
}

/** Never pretends a message was sent: on failure it offers the phone and e-mail. */
function Failure({ text }: { text: string }) {
  const s = useSettings();
  return (
    <p role="alert" className="rounded-lg border border-brick/40 bg-brick-soft px-4 py-3 text-ink sm:col-span-2">
      {text} Vous pouvez aussi nous écrire sur <a className="link" href={`https://wa.me/${s.whatsapp}`}>WhatsApp</a> ou à <a className="link" href={`mailto:${s.email}`}>{s.email}</a>.
    </p>
  );
}

export function PublicForm({ table, fields, submit, success, defaults }: { table: string; fields: Field[]; submit: string; success: ReactNode; defaults?: Record<string, string> }) {
  const { user, profile } = useAuth();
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
    if (error) console.error(error.message);
    setState(error ? "error" : "done");
  }

  if (state === "done") return (
    <div role="status" className="tile flex flex-col items-start gap-4 p-8">
      <CheckCircle2 className="size-10 text-blue" aria-hidden />
      <div className="text-lg leading-relaxed">{success}</div>
      <button type="button" onClick={() => setState("idle")} className="btn-line">Envoyer une autre demande</button>
    </div>
  );
  return (
    <form key={profile?.id ?? "guest"} onSubmit={onSubmit} className="tile grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
      {fields.map((f) => <FieldInput key={f.name} f={f} value={known[f.name] ?? undefined} />)}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
      {state === "error" && <Failure text="L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez." />}
      {state === "off" && <Failure text="Le formulaire n’est pas encore en service." />}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:col-span-2">
        <button type="submit" disabled={state === "busy"} className="btn-brick">{state === "busy" ? "Envoi…" : submit}</button>
        <p className="text-sm">Vos données restent <Link href="/confidentialite/" className="link">confidentielles</Link>.</p>
      </div>
    </form>
  );
}

export function Newsletter() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    if (!supabase) return setState("error");
    setState("busy");
    const { error } = await supabase.from("newsletter_subscribers").insert({ email });
    setState(!error || error.code === "23505" ? "done" : "error"); // already subscribed is fine
  }
  if (state === "done") return <p role="status" className="text-lg font-medium text-white">Merci ! Votre adresse est bien enregistrée.</p>;
  return (
    <form onSubmit={onSubmit}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="nl" className="sr-only">Votre adresse e-mail</label>
        <input id="nl" type="email" name="email" required maxLength={200} autoComplete="email" placeholder="Votre adresse e-mail" className="field flex-1" />
        <button type="submit" disabled={state === "busy"} className="btn-brick">S’abonner</button>
      </div>
      {state === "error" && <p role="alert" className="mt-3 text-ember">L’inscription n’a pas abouti. Réessayez plus tard.</p>}
    </form>
  );
}
