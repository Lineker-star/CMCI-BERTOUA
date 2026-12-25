import { MemberSpace } from "@/components/account";
import { getT } from "@/lib/dict";
import type { Lang } from "@/lib/i18n";
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) { return { title: (await getT((await params).lang as Lang))("Espace membre"), robots: { index: false } }; }
export default function Space() { return <section className="bg-paper"><div className="wrap min-h-[70vh] py-14"><MemberSpace /></div></section>; }
