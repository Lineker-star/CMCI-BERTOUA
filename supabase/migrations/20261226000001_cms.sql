-- CMS: pages made of sections, menus, interface texts, translations and history.
-- Translatable values are JSON objects: {"fr": "…", "en": "…", "es": "…", "ar": "…", "zh": "…", "ko": "…"}.

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title jsonb not null check (jsonb_typeof(title) = 'object'),
  description jsonb not null default '{}' check (jsonb_typeof(description) = 'object'),
  image_url text,
  sort_order int not null default 0,
  is_system boolean not null default false, -- built-in page: can be edited or hidden, not deleted
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique default 'section-' || gen_random_uuid(),
  page text not null references public.pages (slug) on update cascade on delete cascade,
  type text not null check (char_length(type) <= 40),
  content jsonb not null default '{}' check (jsonb_typeof(content) = 'object'),
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sections_page_idx on public.sections (page, sort_order);

create table public.nav_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique default 'lien-' || gen_random_uuid(),
  location text not null default 'header' check (location in ('header', 'footer_1', 'footer_2')),
  parent text references public.nav_items (slug) on update cascade on delete cascade,
  label jsonb not null check (jsonb_typeof(label) = 'object'),
  href text not null,
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index nav_items_parent_idx on public.nav_items (parent);

-- Replaces a label of the interface; slug is the original French text.
create table public.ui_texts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  value jsonb not null check (jsonb_typeof(value) = 'object'),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Existing content: French stays in its columns, the other languages go here: {"en": {"title": "…"}}
do $$
declare t text;
begin
  foreach t in array array['centres','departments','programs','events','sermons','posts','gallery_items','site_settings'] loop
    execute format('alter table public.%I add column translations jsonb not null default ''{}'' check (jsonb_typeof(translations) = ''object'')', t);
  end loop;
end $$;

-- ───────────── History ─────────────
create table public.content_history (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id uuid not null,
  action text not null check (action in ('insert', 'update', 'delete')),
  before jsonb, -- the row as it was, to restore it
  user_id uuid,
  user_name text,
  created_at timestamptz not null default now()
);
create index content_history_row_idx on public.content_history (table_name, row_id, id desc);
create index content_history_recent_idx on public.content_history (id desc);

create function public.record_history() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  target uuid := case when tg_op = 'DELETE' then old.id else new.id end;
begin
  if tg_op = 'UPDATE' and (to_jsonb(old) - 'updated_at' - 'sort_order') = (to_jsonb(new) - 'updated_at' - 'sort_order') then return null; end if;
  if actor is null then return null; end if; -- migrations and SQL editor
  insert into public.content_history (table_name, row_id, action, before, user_id, user_name)
  values (tg_table_name, target, lower(tg_op), case when tg_op = 'INSERT' then null else to_jsonb(old) end, actor,
    (select coalesce(nullif(full_name, ''), email) from public.profiles where id = actor));
  -- Keep the last 20 versions of each item.
  delete from public.content_history h where h.table_name = tg_table_name and h.row_id = target
    and h.id <= (select id from public.content_history where table_name = tg_table_name and row_id = target order by id desc offset 20 limit 1);
  return null;
end $$;

create function public.protect_system_page() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.is_system then raise exception 'system page' using errcode = '42501'; end if;
    return old;
  end if;
  if old.is_system and (new.slug <> old.slug or not new.is_system) then raise exception 'system page' using errcode = '42501'; end if;
  return new;
end $$;
create trigger protect_system before update or delete on public.pages for each row execute function public.protect_system_page();

-- ───────────── Access rules ─────────────
do $$
declare t text;
begin
  foreach t in array array['pages','sections','nav_items','ui_texts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "read published" on public.%I for select to anon, authenticated using (is_published or (select public.is_staff()))', t);
    execute format('create policy "staff insert" on public.%I for insert to authenticated with check ((select public.is_staff()))', t);
    execute format('create policy "staff update" on public.%I for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()))', t);
    execute format('create policy "staff delete" on public.%I for delete to authenticated using ((select public.is_staff()))', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
  foreach t in array array['pages','sections','nav_items','ui_texts','centres','departments','programs','events','sermons','posts','gallery_items','site_settings'] loop
    execute format('create trigger history after insert or update or delete on public.%I for each row execute function public.record_history()', t);
  end loop;
end $$;

alter table public.content_history enable row level security;
revoke all on public.content_history from anon, authenticated;
grant select on public.content_history to authenticated;
create policy "staff read" on public.content_history for select to authenticated using ((select public.is_staff()));
revoke execute on function public.record_history(), public.protect_system_page() from public, anon, authenticated;

-- The home page figures are now edited in their own section.
delete from public.site_settings where slug like 'stat\_%';
