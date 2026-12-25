import { notFound } from "next/navigation";
import { Article } from "@/components/blog";
import { getCollection } from "@/lib/data";
import { SITE_URL, page } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = async () => {
  const posts = await getCollection("posts");
  // A static export needs at least one page, even if the blog is empty.
  return posts.length ? posts.map(({ slug }) => ({ slug })) : [{ slug: "aucun-article" }];
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = (await getCollection("posts")).find((x) => x.slug === slug);
  return p ? page(p.title, p.excerpt ?? p.body.slice(0, 155), `/blog/${slug}/`, p.image_url ?? undefined) : {};
}
export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const posts = await getCollection("posts");
  const post = posts.find((x) => x.slug === slug);
  if (!post) notFound();
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: post.title, datePublished: post.published_on, image: post.image_url ? new URL(post.image_url, SITE_URL).href : undefined, publisher: { "@type": "Organization", name: "CMCI Bertoua" } };
  return (<><Article post={post} more={posts.filter((x) => x.slug !== slug)} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} /></>);
}
