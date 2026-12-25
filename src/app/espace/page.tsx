import { MemberSpace } from "@/components/account";
export const metadata = { title: "Mon espace", robots: { index: false } };
export default function Space() { return <section className="bg-paper"><div className="wrap min-h-[70vh] py-14"><MemberSpace /></div></section>; }
