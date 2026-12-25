import type { MetadataRoute } from "next";
import { getCollection } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
export const dynamic = "force-static";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "a-propos/", "notre-vision/", "notre-eglise/", "mega-eglise/", "centres/", "departements/", "programmes/", "vie-spirituelle/", "sermons/", "medias/", "blog/", "contact/", "nous-rejoindre/", "priere/", "dons/", "confidentialite/"];
  return [...pages.map((p) => ({ url: `${SITE_URL}/${p}` })), ...(await getCollection("posts")).map((p) => ({ url: `${SITE_URL}/blog/${p.slug}/`, lastModified: p.published_on }))];
}
