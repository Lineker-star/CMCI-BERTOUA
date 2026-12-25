"use client";
import { Check, MessageCircle, Reply, Send, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { LANGS, LANG_CODES, m, type Lang } from "@/lib/i18n";
import { mailError, mailer } from "@/lib/mailer";
import { formatDate } from "@/lib/utils";
import { useI18n, useSettings } from "../providers";
import type { Row } from "./config";
import { Notice } from "./shell";

export type Sent = { id: string; row_id: string; table_name: string; to_email: string; subject: string; body: string; status: "envoi" | "envoye" | "echec"; sent_by_name: string | null; created_at: string };
// Written to the visitor, so they do not follow the language of the admin.
const LETTER: Record<Lang, [subject: string, hello: string, end: string]> = {
  fr: ["Réponse de CMCI Bertoua", "Bonjour {name},", "Que Dieu vous bénisse,\nCMCI Bertoua"], en: ["A reply from CMCI Bertoua", "Hello {name},", "God bless you,\nCMCI Bertoua"], es: ["Respuesta de CMCI Bertoua", "Hola {name},", "Que Dios le bendiga,\nCMCI Bertoua"],
  ar: ["رد من CMCI بيرتوا", "مرحبًا {name}،", "بارككم الله،\nCMCI بيرتوا"], zh: ["CMCI 贝尔图阿的回复", "{name}，您好：", "愿神祝福您！\nCMCI 贝尔图阿"], ko: ["CMCI 베르투아의 답변", "{name}님, 안녕하세요.", "하나님의 축복이 함께하시기를 바랍니다.\nCMCI 베르투아"],
};
const MAIL = /^[^@\s<>,;"]+@[^@\s<>,;"]+\.[^@\s<>,;"]+$/;
export function ReplyBox({ table, row, sent, onSent }: { table: string; row: Row; sent: Sent[]; onSent: () => void }) {
  const { t, lang: ui } = useI18n(), s = useSettings();
  const mail = [row.email, row.contact].map((x) => String(x ?? "").trim()).find((x) => MAIL.test(x)), digits = String(row.phone ?? (mail === row.contact ? "" : row.contact) ?? "").replace(/\D/g, "");
  const phone = digits.length === 9 ? `237${digits}` : digits.replace(/^00/, ""), name = String(row.first_name ?? row.full_name ?? row.name ?? "").trim();
  const start = (l: Lang) => ({ subject: LETTER[l][0], body: `${LETTER[l][1].replace("{name}", name).replace(/ ([,،])/, "$1")}\n\n\n\n${LETTER[l][2]}` });
  const [open, setOpen] = useState(false), [lang, setLang] = useState<Lang>("fr"), [v, setV] = useState(() => start("fr")), [touched, setTouched] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(""), [ok, setOk] = useState("");
  const choose = (l: Lang) => { setLang(l); if (!touched) setV(start(l)); };
  async function send() {
    setBusy(true); setError("");
    const r = await mailer("reply", { table, id: row.id, lang, subject: v.subject, body: v.body });
    setBusy(false); onSent();
    if (!r.ok) return setError(mailError(r.error));
    setOk(m("Réponse envoyée.")); setOpen(false); setTouched(false); setV(start(lang));
  }
  return (
    <div className="mt-4 border-t border-line pt-4">
      {sent.map((x) => (
        <details key={x.id} className="mb-3 rounded-xl bg-paper px-4 py-3"><summary className="flex flex-wrap items-center gap-2 text-ink">{x.status === "envoye" ? <Check className="size-4 text-blue" aria-hidden /> : <TriangleAlert className="size-4 text-brick" aria-hidden />}<span className="font-medium">{x.status === "envoye" ? t("Réponse envoyée à {email}", { email: x.to_email }) : t("Réponse non envoyée à {email}", { email: x.to_email })}</span><span className="text-sm">{formatDate(x.created_at, ui, { dateStyle: "medium", timeStyle: "short", timeZone: undefined })}, {x.sent_by_name}</span></summary><p className="mt-3 font-medium text-ink" dir="auto">{x.subject}</p><p className="mt-1 whitespace-pre-line" dir="auto">{x.body}</p></details>
      ))}
      <Notice error={error} ok={ok} />
      <div className="flex flex-wrap gap-3">
        {mail && <button type="button" aria-expanded={open} onClick={() => { setOpen(!open); setOk(""); }} className={open ? "btn-line" : "btn-blue"}><Reply className="size-4" aria-hidden />{open ? t("Fermer la réponse") : t("Répondre par e-mail")}</button>}
        {phone.length >= 9 && <a href={`https://wa.me/${phone}?text=${encodeURIComponent(LETTER.fr[1].replace("{name}", name).replace(/ ,/, ","))}`} target="_blank" rel="noopener noreferrer" className="btn-line"><MessageCircle className="size-4" aria-hidden />WhatsApp</a>}
        {!mail && phone.length < 9 && <p className="text-sm">{t("Cette personne n’a laissé ni e-mail ni téléphone.")}</p>}
      </div>
      {open && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-line">
          <div className="flex items-center gap-3 border-b-4 border-brick bg-night px-5 py-4"><img src={s.logo_url || "/logo.webp"} alt="" className="size-11 rounded-lg bg-white object-contain p-0.5" /><div className="flex-1"><p className="font-display font-bold text-white">{s.site_name || "CMCI Bertoua"}</p><p className="text-sm text-white/75">{t("À {email}", { email: mail! })}</p></div>
            <select aria-label={t("Langue de la réponse")} value={lang} onChange={(e) => choose(e.target.value as Lang)} className="field w-auto">{LANG_CODES.map((l) => <option key={l} value={l}>{LANGS[l].name}</option>)}</select></div>
          <div className="grid gap-4 bg-white p-5" lang={lang} dir={LANGS[lang].dir}>
            <label className="grid gap-1.5 font-medium text-ink">{t("Objet")}<input className="field font-normal" maxLength={200} value={v.subject} onChange={(e) => { setTouched(true); setV({ ...v, subject: e.target.value }); }} /></label>
            <label className="grid gap-1.5 font-medium text-ink">{t("Votre réponse")}<textarea rows={9} maxLength={10000} className="field font-normal leading-relaxed" value={v.body} onChange={(e) => { setTouched(true); setV({ ...v, body: e.target.value }); }} /></label>
          </div>
          <div className="flex flex-wrap items-center gap-4 border-t border-line bg-paper px-5 py-4"><button type="button" disabled={busy || !v.subject.trim() || !v.body.trim() || !touched} onClick={send} className="btn-brick"><Send className="size-4" aria-hidden />{busy ? t("Envoi…") : t("Envoyer la réponse")}</button><p className="text-sm">{t("Le message part avec le logo, les couleurs et les coordonnées de l’église.")}</p></div>
        </div>
      )}
    </div>
  );
}
