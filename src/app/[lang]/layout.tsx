import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Adverts } from "@/components/adverts";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { SiteProviders } from "@/components/providers";
import { TabBar } from "@/components/tabbar";
import { getCollection, trim } from "@/lib/data";
import { getT, siteDict } from "@/lib/dict";
import { LANGS, LANG_CODES, localizeRow, type Lang } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import { themeVars } from "@/lib/utils";
import { fonts } from "../fonts";
import "../globals.css";

type Props = { params: Promise<{ lang: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => LANG_CODES.map((lang) => ({ lang }));
export const viewport: Viewport = { themeColor: "#081733", viewportFit: "cover" };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = (await params) as { lang: Lang };
  const s = await settings(lang);
  return { metadataBase: new URL(SITE_URL), title: { default: s.site_name, template: `%s | ${s.site_name}` }, twitter: { card: "summary_large_image" }, icons: { icon: "/icon.png", apple: "/apple-icon.png" } };
}
async function settings(lang: Lang): Promise<Record<string, string>> {
  return Object.fromEntries((await getCollection("site_settings")).map((r) => localizeRow(r, lang)).map((r) => [r.slug, r.value]));
}

export default async function RootLayout({ params, children }: Props & { children: ReactNode }) {
  const { lang } = (await params) as { lang: Lang };
  const [s, rows, nav, texts, t] = await Promise.all([settings(lang), getCollection("site_settings"), getCollection("nav_items"), getCollection("ui_texts"), getT(lang)]);
  const org = {
    "@context": "https://schema.org", "@type": "Church", name: `${s.site_name}, ${s.site_tagline}`, url: `${SITE_URL}/${lang}/`, logo: `${SITE_URL}/icon-512.png`, image: `${SITE_URL}/og.jpg`,
    telephone: s.phone_1, email: s.email, address: { "@type": "PostalAddress", streetAddress: "Avenue Z.T. Fomum, B.P. 385, Koumé", addressLocality: "Bertoua", addressCountry: "CM" },
    geo: { "@type": "GeoCoordinates", latitude: 4.5786, longitude: 13.6846 }, sameAs: [s.youtube, s.facebook, s.tiktok].filter(Boolean),
  };
  return (
    <html lang={lang} dir={LANGS[lang].dir} className={fonts} style={themeVars(s)} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <link rel="alternate" type="application/rss+xml" title="CMCI Bertoua" href={`/${lang}/feed.xml`} />
        {/* Before the first paint: motion is only prepared when it can really run. */}
        {s.animations?.trim().toLowerCase() !== "non" && <script dangerouslySetInnerHTML={{ __html: `if("IntersectionObserver"in window&&matchMedia("(prefers-reduced-motion: no-preference)").matches)document.documentElement.dataset.anim=""` }} />}
        <a href="#contenu" className="sr-only z-50 bg-white px-4 py-3 font-semibold text-blue focus:not-sr-only focus:fixed focus:start-4 focus:top-4">{t("Aller au contenu")}</a>
        <SiteProviders lang={lang} dict={siteDict(lang)} settings={trim(rows, lang)} nav={trim(nav, lang)} texts={trim(texts, lang)}>
          <Header />
          <main id="contenu" className="overflow-x-clip">{children}</main>
          <Footer />
          <TabBar />
          <Adverts />
        </SiteProviders>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
