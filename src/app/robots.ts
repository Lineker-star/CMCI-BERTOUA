import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  // A test address must stay out of search engines.
  return SITE_URL === "https://cmcibertoua.com" ? { rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/*/espace/", "/*/connexion/", "/*/recherche/"] }, sitemap: `${SITE_URL}/sitemap.xml` } : { rules: { userAgent: "*", disallow: "/" } };
}
