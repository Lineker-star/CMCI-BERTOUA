import type { MetadataRoute } from "next";
export const dynamic = "force-static";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "CMCI Bertoua", short_name: "CMCI Bertoua", description: "Église du Quartier Général, Bertoua", start_url: "/", display: "standalone", lang: "fr", background_color: "#ffffff", theme_color: "#081733",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }] };
}
