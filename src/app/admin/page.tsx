import { Admin } from "@/components/admin/admin";
export const metadata = { title: "Administration", robots: { index: false, follow: false } };
export default function AdminPage() { return <section className="bg-paper"><div className="wrap min-h-[80vh] py-10"><Admin /></div></section>; }
