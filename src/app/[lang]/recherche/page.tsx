import { SiteSearch, type Hit } from "@/components/search";
import { getCollection } from "@/lib/data";
import { getT } from "@/lib/dict";
import { isText, localizeRow, pick, type I18nText, type Lang } from "@/lib/i18n";
import { HOME } from "@/lib/pages";
import { hour } from "@/lib/schedule";
import type { CollectionName } from "@/lib/types";
import { comma, dayName, label } from "@/lib/utils";
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props) { return { title: (await getT((await params).lang as Lang))("Recherche"), robots: { index: false } }; }

/** Every text of a section in one language, to find a page by its content. */
function words(v: unknown, lang: Lang): string {
  if (isText(v)) return pick(v as I18nText, lang);
  return v && typeof v === "object" ? Object.values(v).map((x) => words(x, lang)).filter(Boolean).join(" ") : "";
}
export default async function Search({ params }: Props) {
  const lang = (await params).lang as Lang, t = await getT(lang);
  const get = async <K extends CollectionName>(k: K) => (await getCollection(k)).map((r) => localizeRow(r, lang));
  const [pages, sections, posts, sermons, centres, programs, departments] = await Promise.all([get("pages"), getCollection("sections"), get("posts"), get("sermons"), get("centres"), get("programs"), get("departments")]);
  const index: Hit[] = [
    ...pages.map((p) => ({ kind: t("Page"), title: String(p.title), text: `${p.description ?? ""} ${sections.filter((s) => s.page === p.slug).map((s) => words(s.content, lang)).join(" ")}`, href: p.slug === HOME ? "/" : `/${p.slug}/` })),
    ...posts.map((p) => ({ kind: t("Article"), title: p.title, text: p.excerpt ?? "", href: `/blog/${p.slug}/` })),
    ...sermons.map((s) => ({ kind: t("Sermon"), title: s.title, text: `${s.speaker}${comma(lang)}${t(label("sermons", s.category))}. ${s.summary ?? ""}`, href: "/sermons/" })),
    ...programs.map((p) => ({ kind: t("Programme"), title: p.title, text: `${dayName(p.day_of_week, lang)}${comma(lang)}${hour(p.start_time)} – ${hour(p.end_time)}, ${p.location}`, href: "/programmes/" })),
    ...centres.map((c) => ({ kind: t("Centre"), title: c.name, text: [c.address, c.locality].filter(Boolean).join(", "), href: "/centres/" })),
    ...departments.map((d) => ({ kind: t("Département"), title: d.name, text: `${d.acronym ?? ""} ${d.description ?? ""}`.trim(), href: "/departements/" })),
  ];
  return <section className="wrap min-h-[60vh] py-16 sm:py-24"><h1 className="h1 mb-8 text-center">{t("Recherche")}</h1><SiteSearch index={index} /></section>;
}
