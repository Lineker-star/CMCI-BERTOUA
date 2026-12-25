import type { MetadataRoute } from "next";
import { getCollection } from "@/lib/data";
import { LANG_CODES } from "@/lib/i18n";
import { HOME, RESERVED } from "@/lib/pages";
import { SITE_URL } from "@/lib/site";
export const dynamic = "force-static";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, posts] = await Promise.all([getCollection("pages"), getCollection("posts")]);
  const paths: [path: string, date?: string][] = [...pages.filter((p) => !RESERVED.includes(p.slug)).map((p): [string] => [p.slug === HOME ? "/" : `/${p.slug}/`]), ...posts.map((p): [string, string] => [`/blog/${p.slug}/`, p.published_on])];
  return paths.flatMap(([path, lastModified]) => {
    const languages = Object.fromEntries(LANG_CODES.map((l) => [l, `${SITE_URL}/${l}${path}`]));
    return LANG_CODES.map((l) => ({ url: `${SITE_URL}/${l}${path}`, lastModified, alternates: { languages } }));
  });
}
