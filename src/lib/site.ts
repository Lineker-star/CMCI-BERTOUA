import type { Metadata } from "next";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://cmcibertoua.com";
export const page = (title: string, description: string, path: string, image = "/og.jpg"): Metadata => ({
  title, description, alternates: { canonical: path },
  openGraph: { title, description, url: path, images: [image], siteName: "CMCI Bertoua", locale: "fr_CM", type: "website" },
});
