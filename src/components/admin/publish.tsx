"use client";
import { CalendarClock, ExternalLink, Monitor, Smartphone } from "lucide-react";
import { useState } from "react";
import { LANGS, LANG_CODES, advertIn, localizeRow, type Lang } from "@/lib/i18n";
import type { Advert, Post } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { AdvertView } from "../adverts";
import { useI18n } from "../providers";
import { ShareButtons } from "../share";
import { Empty } from "../ui";
import { fromForm, toForm, useRows } from "./db";
import type { Resource, Row } from "./config";
import { iconBtn } from "./fields";
import { Head, Notice } from "./shell";

/** After publishing: the link and a text ready for each network. */
export function SharePost({ id }: { id: string }) {
  const { t, lang: ui } = useI18n(), { rows, error } = useRows<Post>("posts", "published_on", false);
  const [lang, setLang] = useState<Lang>("fr"), [texts, setTexts] = useState<Partial<Record<Lang, string>>>({});
  const raw = rows?.find((p) => p.id === id);
  if (error) return <Notice error={error} />;
  if (!rows) return <p role="status">{t("Chargement…")}</p>;
  if (!raw) return <Empty>{t("Cet élément n’existe plus.")}</Empty>;
  const post = localizeRow(raw, lang), url = `${location.origin}/${lang}/blog/${post.slug}/`, text = texts[lang] ?? [post.title, post.excerpt].filter(Boolean).join("\n\n");
  const later = raw.publish_at && Date.parse(raw.publish_at) > new Date().getTime();
  return (
    <div className="max-w-3xl">
      <Head title={t("Partager l’article")} back="/posts"><a href={url} target="_blank" className="btn-line"><ExternalLink className="size-4" aria-hidden />{t("Voir sur le site")}</a></Head>
      {raw.is_published === false ? <Notice error={t("Cet article est masqué : rendez-le visible avant de le partager.")} /> : later ? <p className="mb-6 flex items-center gap-3 rounded-lg bg-sky px-4 py-3 font-medium text-ink"><CalendarClock className="size-5 shrink-0" aria-hidden />{t("Cet article paraîtra le {date}. Partagez-le à partir de ce moment.", { date: formatDate(raw.publish_at!, ui, { dateStyle: "long", timeStyle: "short", timeZone: undefined }) })}</p> : null}
      <div className="tile overflow-hidden">
        {post.image_url && <img src={post.image_url} alt="" className="aspect-[1.91/1] w-full object-cover" />}
        <div className="border-b border-line bg-paper p-5"><p className="text-sm">{location.host}</p><p className="font-display text-lg font-semibold text-ink" lang={lang} dir={LANGS[lang].dir}>{post.title}</p></div>
        <div className="grid gap-5 p-5 sm:p-7">
          <div role="group" aria-label={t("Langue du partage")} className="flex flex-wrap gap-1.5">{LANG_CODES.map((l) => <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)} className="chip px-3">{LANGS[l].name}</button>)}</div>
          <label className="grid gap-1.5 font-medium text-ink">{t("Texte qui accompagne le lien")}<textarea rows={5} className="field font-normal" lang={lang} dir={LANGS[lang].dir} value={text} onChange={(e) => setTexts({ ...texts, [lang]: e.target.value })} /></label>
          <ShareButtons url={url} title={post.title} text={text} big />
          <p className="text-sm">{t("Facebook et LinkedIn n’acceptent pas de texte préparé : copiez-le, puis collez-le dans votre publication.")}</p>
          <p className="text-sm">{t("Pour publier automatiquement ailleurs, donnez cette adresse à un service comme Zapier ou IFTTT :")} <a className="link break-all" dir="ltr" href={`/${lang}/feed.xml`} target="_blank">{location.origin}/{lang}/feed.xml</a></p>
        </div>
      </div>
    </div>
  );
}

/** The advert as visitors will see it, updated while typing. */
export function AdvertPreview({ r, v, lang }: { r: Resource; v: Record<string, unknown>; lang: Lang }) {
  const { t } = useI18n(), [phone, setPhone] = useState(() => innerWidth < 768), form = { ...v, ...fromForm(v, r.fields) } as unknown as Advert, ad = advertIn(form, lang);
  const name = LANGS[lang].name;
  return (
    <section className="mb-6"><div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-semibold">{t("Aperçu")}</h2><div className="flex gap-1">{([[false, Monitor, t("Ordinateur")], [true, Smartphone, t("Téléphone")]] as const).map(([v, Icon, l]) => <button key={l} type="button" aria-pressed={phone === v} aria-label={l} title={l} onClick={() => setPhone(v)} className={`${iconBtn} aria-pressed:bg-blue aria-pressed:text-white`}><Icon className="size-5" /></button>)}</div></div>
      {!ad ? <p className="rounded-2xl border border-dashed border-line bg-white px-5 py-8 text-center">{t("Sans titre en {language}, cette publicité n’apparaît pas pour les visiteurs de cette langue.", { language: name })}</p> : <div inert lang={lang} dir={LANGS[lang].dir} className={`rounded-2xl bg-line/60 p-3 sm:p-8 ${ad.kind === "card" ? "grid justify-items-end" : ""}`}><div className={ad.kind === "card" ? "w-full max-w-96" : `mx-auto overflow-hidden rounded-3xl transition-[max-width] duration-500 ease-soft ${phone ? "max-w-[390px]" : ad.kind === "bar" || ad.image_url ? "max-w-[980px]" : "max-w-[620px]"}`}><AdvertView ad={{ ...ad, title: ad.title || t("Titre"), kind: ad.kind ?? "popup", theme: ad.theme ?? "night" }} /></div></div>}
    </section>
  );
}

/** Fills an advert from an event or a programme that already exists, in every language. */
export function AdvertSource({ onPick }: { onPick: (v: Record<string, unknown>) => void }) {
  const { t, lang } = useI18n(), events = useRows<Row>("events", "starts_at", false, 100).rows, programs = useRows<Row>("programs", "day_of_week", true).rows;
  const all = [...(events ?? []).map((x) => ["e", x] as const), ...(programs ?? []).map((x) => ["p", x] as const)];
  function pick(key: string) {
    const found = all.find(([, x]) => x.id === key);
    if (!found) return;
    const [kind, x] = found, f = toForm(x, [{ name: "title", label: "", tr: true }, { name: "description", label: "", tr: true }]);
    onPick({ title: f.title, body: f.description, image_url: x.image_url ? { fr: x.image_url } : {}, cta_href: "/programmes/", ...(kind === "e" ? { ends_at: x.ends_at ?? x.starts_at } : {}) });
  }
  const list = (k: string) => all.filter(([a]) => a === k).map(([, x]) => <option key={x.id} value={x.id}>{String(localizeRow(x, lang).title)}</option>);
  return <label className="mb-5 grid max-w-xl gap-1.5 font-medium text-ink">{t("Partir d’un événement ou d’un programme")}<select className="field" defaultValue="" onChange={(e) => pick(e.target.value)}><option value="">{t("Commencer sans modèle")}</option><optgroup label={t("Événements")}>{list("e")}</optgroup><optgroup label={t("Programmes")}>{list("p")}</optgroup></select></label>;
}
