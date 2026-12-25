import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fonts } from "../fonts";
import "../globals.css";
export const metadata: Metadata = { title: "Administration | CMCI Bertoua", icons: { icon: "/icon.png" }, robots: { index: false } };
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <html lang="fr" className={fonts} suppressHydrationWarning><body>{children}</body></html>;
}
