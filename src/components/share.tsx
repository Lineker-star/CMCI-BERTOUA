"use client";
import { Check, Link2, Mail, MessageCircle, Share2 } from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Facebook } from "./icons";
import { useI18n } from "./providers";

const svg = (d: string) => <svg viewBox="0 0 24 24" className="size-4.5" fill="currentColor" aria-hidden><path d={d} /></svg>;
const q = encodeURIComponent;
type Network = [name: string, icon: ReactNode, color: string, link: (url: string, text: string, title: string) => string];
const NETWORKS: Network[] = [
  ["Facebook", <Facebook key="f" className="size-4.5" />, "#1877f2", (u) => `https://www.facebook.com/sharer/sharer.php?u=${q(u)}`],
  ["WhatsApp", <MessageCircle key="w" className="size-4.5" aria-hidden />, "#128c4b", (u, t) => `https://wa.me/?text=${q(`${t}\n${u}`)}`],
  ["X", svg("M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"), "#111111", (u, t) => `https://x.com/intent/post?text=${q(t.slice(0, 240))}&url=${q(u)}`],
  ["Telegram", svg("M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"), "#1c7fb5", (u, t) => `https://t.me/share/url?url=${q(u)}&text=${q(t)}`],
  ["LinkedIn", svg("M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"), "#0a66c2", (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${q(u)}`],
];
const never = () => () => {};
/** Buttons that open each network with the link and the text ready. */
export function ShareButtons({ url, title, text = title, big = false }: { url: string; title: string; text?: string; big?: boolean }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState("");
  const native = useSyncExternalStore(never, () => "share" in navigator, () => false);
  const copy = async (what: string, kind: string) => { try { await navigator.clipboard.writeText(what); setCopied(kind); setTimeout(() => setCopied(""), 2500); } catch { prompt(t("Copiez ce lien"), what); } };
  const box = big ? "min-h-12 px-4" : "size-11 justify-center";
  return (
    <ul className="flex flex-wrap gap-2">
      {NETWORKS.map(([name, icon, color, link]) => <li key={name}><a href={link(url, text, title)} target="_blank" rel="noopener noreferrer" aria-label={t("Partager sur {name}", { name })} title={name} style={{ background: color }} className={`${box} inline-flex items-center gap-2.5 rounded-lg font-semibold text-white transition-transform duration-300 hover:-translate-y-0.5`}>{icon}{big && name}</a></li>)}
      <li><a href={`mailto:?subject=${q(title)}&body=${q(`${text}\n\n${url}`)}`} aria-label={t("Partager par e-mail")} title={t("E-mail")} className={`${box} inline-flex items-center gap-2.5 rounded-lg border border-line bg-white font-semibold text-ink hover:border-blue`}><Mail className="size-4.5" aria-hidden />{big && t("E-mail")}</a></li>
      <li><button type="button" onClick={() => copy(url, "url")} aria-label={t("Copier le lien")} title={t("Copier le lien")} className={`${box} inline-flex items-center gap-2.5 rounded-lg border border-line bg-white font-semibold text-ink hover:border-blue`}>{copied === "url" ? <Check className="size-4.5 text-blue" aria-hidden /> : <Link2 className="size-4.5" aria-hidden />}{big && (copied === "url" ? t("Lien copié") : t("Copier le lien"))}</button></li>
      {big && <li><button type="button" onClick={() => copy(`${text}\n\n${url}`, "text")} className={`${box} inline-flex items-center gap-2.5 rounded-lg border border-line bg-white font-semibold text-ink hover:border-blue`}>{copied === "text" ? t("Texte copié") : t("Copier le texte et le lien")}</button></li>}
      {native && <li><button type="button" onClick={() => navigator.share({ title, text, url }).catch(() => {})} aria-label={t("Autres applications")} title={t("Autres applications")} className={`${box} inline-flex items-center gap-2.5 rounded-lg border border-line bg-white font-semibold text-ink hover:border-blue`}><Share2 className="size-4.5" aria-hidden />{big && t("Autres applications")}</button></li>}
      <li role="status" className="sr-only">{copied && t("Lien copié")}</li>
    </ul>
  );
}
