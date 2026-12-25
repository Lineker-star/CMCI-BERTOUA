import CmsPage, { cmsMetadata } from "@/components/cms-page";
import { getCollection } from "@/lib/data";
import type { Lang } from "@/lib/i18n";
import { HOME, RESERVED } from "@/lib/pages";
type Props = { params: Promise<{ lang: string; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = async () => {
  const slugs = (await getCollection("pages")).map((p) => p.slug).filter((s) => s !== HOME && !RESERVED.includes(s));
  return (slugs.length ? slugs : ["aucune-page"]).map((slug) => ({ slug })); // a static export needs at least one
};
export async function generateMetadata({ params }: Props) { const { slug, lang } = await params; return cmsMetadata(slug, lang as Lang); }
export default async function Page({ params }: Props) { const { slug, lang } = await params; return <CmsPage slug={slug} lang={lang as Lang} />; }
