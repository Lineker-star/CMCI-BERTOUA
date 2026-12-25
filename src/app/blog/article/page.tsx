import { LiveArticle } from "@/components/blog";
import { getCollection } from "@/lib/data";
export const metadata = { title: "Article", robots: { index: false } };
export default async function LivePost() { return <LiveArticle posts={await getCollection("posts")} />; }
