-- CMCI Bertoua: schema, row-level security and storage.
create type public.user_role as enum ('member', 'editor', 'admin');
create type public.request_status as enum ('nouveau', 'en_cours', 'traite', 'archive');
create type public.donation_status as enum ('promesse', 'confirme', 'annule');

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- ───────────── Accounts ─────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 40),
  locality text check (char_length(locality) <= 120),
  role public.user_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, left(new.raw_user_meta_data ->> 'full_name', 120));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- SECURITY DEFINER so that policies on profiles do not recurse.
create function public.is_staff() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('editor', 'admin'))
$$;
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin')
$$;

create function public.set_user_role(target uuid, new_role public.user_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if target = (select auth.uid()) then raise exception 'cannot change own role'; end if;
  update public.profiles set role = new_role where id = target;
end $$;

-- ───────────── Published content ─────────────
create table public.centres (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  pastor text,
  locality text not null,
  address text,
  phone text,
  distance_km numeric(6, 1) not null default 0 check (distance_km >= 0),
  type text not null default 'local' check (type in ('main', 'local', 'mission')),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  acronym text,
  description text,
  field text not null default 'service' check (field in ('priere', 'formation', 'service', 'communication', 'administration')),
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  day_of_week smallint not null check (day_of_week between 0 and 6), -- 0 = Sunday
  start_time time not null,
  end_time time not null, -- earlier than start_time: ends the next day
  location text not null,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  image_url text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);

create table public.sermons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  speaker text not null,
  summary text,
  preached_on date not null,
  duration_min int check (duration_min > 0),
  category text not null default 'culte' check (category in ('culte', 'enseignement', 'priere', 'louange')),
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  audio_url text,
  notes_url text,
  image_url text,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  excerpt text,
  body text not null,
  category text not null default 'nouvelles' check (category in ('enseignement', 'missions', 'nouvelles', 'ressources', 'societe', 'temoignage')),
  image_url text,
  published_on date not null default current_date,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  image_url text not null,
  caption text not null,
  category text not null check (category in ('cultes', 'nuits', 'conferences', 'missions', 'activites', 'archives', 'louange')),
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  value text not null default '',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index posts_published_idx on public.posts (published_on desc) where is_published;
create index sermons_published_idx on public.sermons (preached_on desc) where is_published;
create index events_starts_idx on public.events (starts_at) where is_published;

-- ───────────── What visitors send ─────────────
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  first_name text not null check (char_length(first_name) between 1 and 80),
  last_name text check (char_length(last_name) <= 80),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone text check (char_length(phone) <= 40),
  locality text check (char_length(locality) <= 120),
  recipient text not null check (char_length(recipient) <= 80),
  message text not null check (char_length(message) between 2 and 5000),
  status public.request_status not null default 'nouveau',
  created_at timestamptz not null default now()
);

create table public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text check (char_length(name) <= 120),
  contact text check (char_length(contact) <= 200),
  subject text not null check (char_length(subject) <= 80),
  message text not null check (char_length(message) between 2 and 5000),
  wants_contact boolean not null default false,
  status public.request_status not null default 'nouveau',
  created_at timestamptz not null default now()
);

create table public.join_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  full_name text not null check (char_length(full_name) between 1 and 120),
  phone text not null check (char_length(phone) between 4 and 40),
  email text check (char_length(email) <= 200),
  locality text check (char_length(locality) <= 120),
  interest text not null check (char_length(interest) <= 120),
  centre text check (char_length(centre) <= 160),
  message text check (char_length(message) <= 3000),
  status public.request_status not null default 'nouveau',
  created_at timestamptz not null default now()
);

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  full_name text not null check (char_length(full_name) between 1 and 120),
  phone text not null check (char_length(phone) between 4 and 40),
  email text check (char_length(email) <= 200),
  amount_xaf int not null check (amount_xaf between 100 and 100000000),
  purpose text not null check (char_length(purpose) <= 80),
  message text check (char_length(message) <= 2000),
  status public.donation_status not null default 'promesse',
  created_at timestamptz not null default now()
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  created_at timestamptz not null default now()
);
create unique index newsletter_email_key on public.newsletter_subscribers (lower(email));

-- Caps how fast public forms can fill a table, whoever is sending.
create function public.throttle_inserts() returns trigger language plpgsql security definer set search_path = '' as $$
declare recent int;
begin
  execute format('select count(*) from public.%I where created_at > now() - interval ''1 minute''', tg_table_name) into recent;
  if recent >= 30 then raise exception 'too many requests' using errcode = '54000'; end if;
  new.created_at = now();
  return new;
end $$;

-- ───────────── Row-level security ─────────────
do $$
declare t text;
begin
  foreach t in array array['centres','departments','programs','events','sermons','posts','gallery_items','site_settings'] loop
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

  foreach t in array array['contact_messages','prayer_requests','join_requests','donations','newsletter_subscribers'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant insert on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    -- Only admins read what people confide to the church.
    execute format('create policy "admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
    execute format('create trigger throttle before insert on public.%I for each row execute function public.throttle_inserts()', t);
    if t = 'newsletter_subscribers' then
      execute format('create policy "admin read" on public.%I for select to authenticated using ((select public.is_admin()))', t);
      execute format('create policy "anyone subscribes" on public.%I for insert to anon, authenticated with check (true)', t);
    else
      execute format('create index on public.%I (created_at desc)', t);
      execute format('create index on public.%I (user_id)', t);
      execute format('create policy "own or admin read" on public.%I for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()))', t);
      execute format('create policy "anyone sends" on public.%I for insert to anon, authenticated with check (user_id is not distinct from (select auth.uid()) and status = %L)',
        t, case when t = 'donations' then 'promesse' else 'nouveau' end);
    end if;
  end loop;
end $$;

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, locality) on public.profiles to authenticated; -- never the role
create policy "own or admin read" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "own update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create trigger touch before update on public.profiles for each row execute function public.touch_updated_at();

revoke execute on function public.handle_new_user(), public.throttle_inserts(), public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.set_user_role(uuid, public.user_role) from public, anon;
grant execute on function public.set_user_role(uuid, public.user_role) to authenticated;
grant execute on function public.is_staff(), public.is_admin() to anon, authenticated;

-- ───────────── Storage ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg','image/png','image/webp','image/avif','application/pdf','audio/mpeg'])
on conflict (id) do nothing;
create policy "staff read media" on storage.objects for select to authenticated using (bucket_id = 'media' and (select public.is_staff()));
create policy "staff upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.is_staff()));
create policy "staff update media" on storage.objects for update to authenticated using (bucket_id = 'media' and (select public.is_staff()));
create policy "staff delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.is_staff()));
