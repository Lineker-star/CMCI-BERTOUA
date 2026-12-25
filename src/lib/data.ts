// Build time only: importing this in a client component would ship all the content to the browser.
import { BLOCKS } from "./blocks";
import { seedRows } from "./content";
import type { Lang } from "./i18n";
import { fetchCached } from "./live";
import type { CollectionName, Collections } from "./types";

export async function getCollection<K extends CollectionName>(name: K): Promise<Collections[K][]> {
  const seeds = seedRows(name), rows = await fetchCached(name);
  if (!rows) return seeds;
  // Until the CMS migration is applied, the existing rows have no translations of their own.
  const known = new Map(seeds.map((s) => [s.slug, s]));
  // A setting added by a new version of the site keeps its default until it is saved in the database.
  const added = name === "site_settings" ? seeds.filter((s) => !rows.some((r) => r.slug === s.slug)) : [];
  return [...rows, ...added].map((r) => ("translations" in r || !known.has(r.slug) ? r : { ...r, translations: (known.get(r.slug) as { translations?: object }).translations }));
}

export type PageData = { [K in CollectionName]?: Collections[K][] };
/** What a page needs to be drawn: its sections and the collections they show, in one language. */
export async function getPageData(slug: string, lang: Lang): Promise<{ page: Collections["pages"] | undefined; data: PageData }> {
  const [pages, sections] = await Promise.all([getCollection("pages"), getCollection("sections")]);
  const mine = sections.filter((s) => s.page === slug);
  const names = new Set(mine.flatMap((s) => BLOCKS[s.type]?.needs ?? []));
  const data: Record<string, unknown> = { sections: mine.map((s) => ({ ...s, content: trim(s.content, lang) })) };
  for (const n of names) data[n] = trim(await getCollection(n), lang);
  return { page: pages.find((p) => p.slug === slug), data };
}

/** Keeps French and the page's language only, to send lighter pages. */
export function trim<V>(v: V, lang: Lang): V {
  if (Array.isArray(v)) return v.map((x) => trim(x, lang)) as V;
  if (v && typeof v === "object") {
    const keep = (k: string) => k === "fr" || k === lang || !["en", "es", "ar", "zh", "ko"].includes(k);
    return Object.fromEntries(Object.entries(v).filter(([k]) => keep(k)).map(([k, x]) => [k, trim(x, lang)])) as V;
  }
  return v;
}
