import { supabase } from "./supabase";
import { seedRows } from "./content";
import type { CollectionName, Collections } from "./types";

const ORDER: Record<CollectionName, [column: string, ascending: boolean]> = {
  centres: ["distance_km", true], departments: ["sort_order", true], programs: ["day_of_week", true], events: ["starts_at", true],
  sermons: ["preached_on", false], posts: ["published_on", false], gallery_items: ["sort_order", true], site_settings: ["label", true],
};

/** Published rows from Supabase, or null when it cannot answer. */
export async function fetchPublished<K extends CollectionName>(name: K): Promise<Collections[K][] | null> {
  if (!supabase) return null;
  const [col, ascending] = ORDER[name];
  const { data, error } = await supabase.from(name).select("*").eq("is_published", true).order(col, { ascending }).order("slug");
  if (error) {
    console.warn(`[supabase] ${name}: ${error.message}`);
    return null;
  }
  return data as Collections[K][];
}

/** Used by pages at build time. */
export async function getCollection<K extends CollectionName>(name: K): Promise<Collections[K][]> {
  return (await fetchPublished(name)) ?? seedRows(name);
}

export type Settings = Record<string, string>;
export const toSettings = (rows: { slug: string; value: string }[]): Settings => Object.fromEntries(rows.map((r) => [r.slug, r.value]));
export const getSettings = async () => toSettings(await getCollection("site_settings"));
