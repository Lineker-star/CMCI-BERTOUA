import { getPageData, trim } from "@/lib/data";
import { pick, type Lang } from "@/lib/i18n";
import { HOME } from "@/lib/pages";
import { page as meta } from "@/lib/site";
import { PageDataProvider } from "./providers";
import { PageView } from "./sections";

export async function cmsMetadata(slug: string, lang: Lang) {
  const { page } = await getPageData(slug, lang);
  if (!page) return {};
  const m = meta(lang, pick(page.title, lang), pick(page.description, lang), slug === HOME ? "/" : `/${slug}/`, page.image_url ?? undefined);
  return slug === HOME ? { ...m, title: { absolute: pick(page.title, lang) } } : m;
}
export default async function CmsPage({ slug, lang }: { slug: string; lang: Lang }) {
  const { page, data } = await getPageData(slug, lang);
  return <PageDataProvider data={data}><PageView slug={slug} initial={page && trim(page, lang)} /></PageDataProvider>;
}
