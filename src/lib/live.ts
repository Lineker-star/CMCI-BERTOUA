import { supabase } from "./supabase";
import type { CollectionName, Collections } from "./types";

const ORDER: Record<CollectionName, [column: string, ascending: boolean]> = {
  centres: ["distance_km", true], departments: ["sort_order", true], programs: ["day_of_week", true], events: ["starts_at", true],
  sermons: ["preached_on", false], posts: ["published_on", false], gallery_items: ["sort_order", true], site_settings: ["label", true],
  pages: ["sort_order", true], sections: ["sort_order", true], nav_items: ["sort_order", true], ui_texts: ["slug", true], adverts: ["sort_order", true],
};

/** Published rows from Supabase, or null when it cannot answer. */
export type Only = [column: string, value: string];
export async function fetchPublished<K extends CollectionName>(name: K, only?: Only): Promise<Collections[K][] | null> {
  if (!supabase) return null;
  const [col, ascending] = ORDER[name];
  let query = supabase.from(name).select("*").eq("is_published", true);
  if (only) query = query.eq(...only);
  const { data, error } = await query.order(col, { ascending }).order("slug").limit(2000);
  if (error) {
    console.warn(`[supabase] ${name}: ${error.message}`);
    return null;
  }
  return data as unknown as Collections[K][];
}

// Moving between pages must not download the same table again and again.
const cache = new Map<string, { at: number; rows: Promise<unknown> }>();
export function fetchCached<K extends CollectionName>(name: K, only?: Only) {
  const key = [name, ...(only ?? [])].join(":");
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 30_000) return hit.rows as Promise<Collections[K][] | null>;
  const rows = fetchPublished(name, only);
  cache.set(key, { at: Date.now(), rows });
  return rows;
}
