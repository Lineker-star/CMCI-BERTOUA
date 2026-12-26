-- A poster carries words: it belongs to one language. A photo without words can be shared by all.
alter table public.adverts add column if not exists image_shared boolean not null default false;
notify pgrst, 'reload schema';
