import { LiveArticle } from "@/components/blog";
import { getCollection, trim } from "@/lib/data";
import type { Lang } from "@/lib/i18n";
export const metadata = { robots: { index: false } };
export default async function LivePost({ params }: { params: Promise<{ lang: string }> }) { return <LiveArticle posts={trim(await getCollection("posts"), (await params).lang as Lang)} />; }
