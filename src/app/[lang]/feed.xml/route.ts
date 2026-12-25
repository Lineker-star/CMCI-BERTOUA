import { getCollection } from "@/lib/data";
import { LANG_CODES, localizeRow, type Lang } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import { plain } from "@/lib/utils";
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => LANG_CODES.map((lang) => ({ lang }));
const x = (s: string) => s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!);
/** News feed: readers and automatic posting tools (Zapier, IFTTT, Make…) follow it. */
export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang, posts = (await getCollection("posts")).slice(0, 30).map((p) => localizeRow(p, lang));
  const items = posts.map((p) => { const url = `${SITE_URL}/${lang}/blog/${p.slug}/`; return `<item><title>${x(p.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(`${p.published_on}T08:00:00Z`).toUTCString()}</pubDate><description>${x(p.excerpt || plain(p.body).slice(0, 300))}</description>${p.image_url ? `<media:content medium="image" url="${x(new URL(p.image_url, SITE_URL).href)}"/>` : ""}</item>`; });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>CMCI Bertoua</title><link>${SITE_URL}/${lang}/blog/</link><description>CMCI Bertoua</description><language>${lang}</language>${items.join("")}</channel></rss>`, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
