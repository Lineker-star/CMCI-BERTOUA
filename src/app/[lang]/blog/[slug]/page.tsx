import { notFound } from "next/navigation";
import { Article } from "@/components/blog";
import { getCollection, trim } from "@/lib/data";
import { localizeRow, type Lang } from "@/lib/i18n";
import { SITE_URL, page } from "@/lib/site";
import { plain } from "@/lib/utils";

type Props = { params: Promise<{ lang: string; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = async () => {
  const posts = (await getCollection("posts")).filter((p) => p.slug !== "article");
  return posts.length ? posts.map(({ slug }) => ({ slug })) : [{ slug: "aucun-article" }];
};
export async function generateMetadata({ params }: Props) {
  const { slug, lang } = (await params) as { slug: string; lang: Lang };
  const raw = (await getCollection("posts")).find((x) => x.slug === slug);
  if (!raw) return {};
  const p = localizeRow(raw, lang);
  return page(lang, p.title, p.excerpt ?? plain(p.body).slice(0, 155), `/blog/${slug}/`, p.image_url ?? undefined);
}
export default async function PostPage({ params }: Props) {
  const { slug, lang } = (await params) as { slug: string; lang: Lang };
  const posts = trim(await getCollection("posts"), lang);
  const post = posts.find((x) => x.slug === slug);
  if (!post) notFound();
  const local = localizeRow(post, lang);
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: local.title, inLanguage: lang, datePublished: post.published_on, image: post.image_url ? new URL(post.image_url, SITE_URL).href : undefined, publisher: { "@type": "Organization", name: "CMCI Bertoua" } };
  return (<><Article post={post} more={posts.filter((x) => x.slug !== slug).slice(0, 3)} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} /></>);
}
