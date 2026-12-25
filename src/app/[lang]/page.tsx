import CmsPage, { cmsMetadata } from "@/components/cms-page";
import type { Lang } from "@/lib/i18n";
import { HOME } from "@/lib/pages";
type Props = { params: Promise<{ lang: string }> };
export const generateMetadata = async ({ params }: Props) => cmsMetadata(HOME, (await params).lang as Lang);
export default async function Home({ params }: Props) { return <CmsPage slug={HOME} lang={(await params).lang as Lang} />; }
