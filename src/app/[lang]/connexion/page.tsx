import { AuthForm } from "@/components/account";
import { getT } from "@/lib/dict";
import type { Lang } from "@/lib/i18n";
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) { return { title: (await getT((await params).lang as Lang))("Espace membre"), robots: { index: false } }; }
export default function Login() { return <section className="bg-paper"><div className="mx-auto min-h-[70vh] max-w-xl px-5 py-16"><AuthForm /></div></section>; }
