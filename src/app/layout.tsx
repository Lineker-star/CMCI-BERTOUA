import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Providers } from "@/components/providers";
import { getCollection, toSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const title = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-title", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const description = "Église du Quartier Général de la CMCI à Bertoua, Cameroun : cultes, nuits de prière, sermons, centres et départements de la Province Spirituelle du QG.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "CMCI Bertoua | Église du Quartier Général", template: "%s | CMCI Bertoua" },
  description,
  openGraph: { siteName: "CMCI Bertoua", locale: "fr_CM", type: "website", images: ["/og.jpg"], description },
  twitter: { card: "summary_large_image" },
  icons: { apple: "/apple-icon.png" },
};
export const viewport: Viewport = { themeColor: "#081733" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const rows = await getCollection("site_settings");
  const s = toSettings(rows);
  const org = {
    "@context": "https://schema.org", "@type": "Church", name: "CMCI Bertoua, Église du Quartier Général", url: SITE_URL, logo: `${SITE_URL}/icon-512.png`, image: `${SITE_URL}/og.jpg`,
    telephone: s.phone_1, email: s.email, address: { "@type": "PostalAddress", streetAddress: "Avenue Z.T. Fomum, B.P. 385, Koumé", addressLocality: "Bertoua", addressCountry: "CM" },
    geo: { "@type": "GeoCoordinates", latitude: 4.5786, longitude: 13.6846 }, sameAs: [s.youtube, s.facebook, s.tiktok].filter(Boolean),
  };
  return (
    <html lang="fr" className={`${title.variable} ${body.variable}`} data-scroll-behavior="smooth">
      <body>
        <a href="#contenu" className="sr-only z-50 bg-white px-4 py-3 font-semibold text-blue focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Aller au contenu</a>
        <Providers settings={rows}>
          <Header />
          <main id="contenu">{children}</main>
          <Footer />
        </Providers>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
