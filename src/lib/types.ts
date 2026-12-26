import type { I18nText, Lang } from "./i18n";
type Base = { id: string; slug: string; is_published: boolean };
type Translated = { translations?: Partial<Record<Lang, Record<string, string>>> };
export type Centre = Base & Translated & { name: string; pastor: string | null; locality: string; address: string | null; phone: string | null; distance_km: number; type: "main" | "local" | "mission"; lat: number; lng: number };
export type Department = Base & Translated & { name: string; acronym: string | null; description: string | null; field: string; sort_order: number };
export type Program = Base & Translated & { title: string; description: string | null; day_of_week: number; start_time: string; end_time: string; location: string };
export type ChurchEvent = Base & Translated & { title: string; description: string | null; starts_at: string; ends_at: string | null; location: string | null; image_url: string | null };
export type Sermon = Base & Translated & { title: string; speaker: string; summary: string | null; preached_on: string; duration_min: number | null; category: string; youtube_id: string | null; audio_url: string | null; notes_url: string | null; image_url: string | null; is_featured: boolean };
export type Post = Base & Translated & { title: string; excerpt: string | null; body: string; category: string; image_url: string | null; published_on: string; author?: string | null; publish_at?: string | null };
export type GalleryItem = Base & Translated & { image_url: string; caption: string; category: string; sort_order: number };
export type Setting = Base & Translated & { label: string; value: string };
export type Advert = Base & Translated & { kind: "popup" | "card" | "bar"; title: string; body: string | null; image_url: string | null; image_shared?: boolean; cta_label: string | null; cta_href: string | null; theme: string; page: string | null; starts_at: string | null; ends_at: string | null; delay_s: number; frequency: string; sort_order: number; updated_at?: string };
export type Page = Base & { title: I18nText; description: I18nText; image_url: string | null; sort_order: number; is_system: boolean };
export type Section = Base & { page: string; type: string; content: Record<string, unknown>; sort_order: number };
export type NavItem = Base & { location: "header" | "footer_1" | "footer_2"; parent: string | null; label: I18nText; href: string; sort_order: number };
export type UiText = Base & { value: I18nText };

export type Collections = {
  centres: Centre; departments: Department; programs: Program; events: ChurchEvent;
  sermons: Sermon; posts: Post; gallery_items: GalleryItem; site_settings: Setting;
  pages: Page; sections: Section; nav_items: NavItem; ui_texts: UiText; adverts: Advert;
};
export type CollectionName = keyof Collections;

/** Columns that exist in every language. */
export const TRANSLATED: Partial<Record<CollectionName, string[]>> = {
  centres: ["name", "pastor", "locality", "address"], departments: ["name", "description"], programs: ["title", "description", "location"], events: ["title", "description", "location"],
  sermons: ["title", "speaker", "summary"], posts: ["title", "excerpt", "body"], gallery_items: ["caption"], site_settings: ["value"], adverts: ["title", "body", "cta_label", "image_url"],
};
