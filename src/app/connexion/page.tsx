import { AuthForm } from "@/components/account";
export const metadata = { title: "Espace membre", robots: { index: false } };
export default function Login() { return <section className="bg-paper"><div className="mx-auto min-h-[70vh] max-w-xl px-5 py-16"><AuthForm /></div></section>; }
