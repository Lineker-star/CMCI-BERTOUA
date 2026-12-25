type Base = { id: string; slug: string; is_published: boolean };
export type Centre = Base & { name: string; pastor: string | null; locality: string; address: string | null; phone: string | null; distance_km: number; type: "main" | "local" | "mission"; lat: number; lng: number };
export type Department = Base & { name: string; acronym: string | null; description: string | null; field: string; sort_order: number };
export type Program = Base & { title: string; description: string | null; day_of_week: number; start_time: string; end_time: string; location: string };
export type ChurchEvent = Base & { title: string; description: string | null; starts_at: string; ends_at: string | null; location: string | null; image_url: string | null };
export type Sermon = Base & { title: string; speaker: string; summary: string | null; preached_on: string; duration_min: number | null; category: string; youtube_id: string | null; audio_url: string | null; notes_url: string | null; image_url: string | null; is_featured: boolean };
export type Post = Base & { title: string; excerpt: string | null; body: string; category: string; image_url: string | null; published_on: string };
export type GalleryItem = Base & { image_url: string; caption: string; category: string; sort_order: number };
export type Setting = Base & { label: string; value: string };

export type Collections = {
  centres: Centre; departments: Department; programs: Program; events: ChurchEvent;
  sermons: Sermon; posts: Post; gallery_items: GalleryItem; site_settings: Setting;
};
export type CollectionName = keyof Collections;
