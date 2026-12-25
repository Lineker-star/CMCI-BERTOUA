import { readdirSync } from "node:fs";
import path from "node:path";
import { AdminApp } from "@/components/admin/app";
import { getCollection } from "@/lib/data";
export default async function AdminPage() {
  // Photos shipped with the site, offered in the media picker.
  const images = readdirSync(path.join(process.cwd(), "public/images"), { recursive: true }).map((f) => `/images/${String(f).replaceAll("\\", "/")}`).filter((f) => f.endsWith(".webp") && !f.endsWith("-sm.webp"));
  return <AdminApp settings={await getCollection("site_settings")} images={images} />;
}
