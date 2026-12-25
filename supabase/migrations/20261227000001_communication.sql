-- Adverts, scheduled articles, replies to visitors, login codes sent by e-mail.

-- ───────────── Articles: author and scheduled publication ─────────────
alter table public.posts add column author text check (char_length(author) <= 120), add column publish_at timestamptz;
drop policy "read published" on public.posts;
create policy "read published" on public.posts for select to anon, authenticated
  using ((is_published and (publish_at is null or publish_at <= now())) or (select public.is_staff()));

-- ───────────── Adverts ─────────────
create table public.adverts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  kind text not null default 'popup' check (kind in ('popup', 'card', 'bar')),
  title text not null check (char_length(title) <= 160),
  body text check (char_length(body) <= 1500),
  image_url text,
  cta_label text check (char_length(cta_label) <= 60),
  cta_href text,
  theme text not null default 'night' check (theme in ('night', 'blue', 'brick', 'white')),
  page text, -- empty: every page
  starts_at timestamptz,
  ends_at timestamptz,
  delay_s int not null default 3 check (delay_s between 0 and 120),
  frequency text not null default 'daily' check (frequency in ('always', 'daily', 'weekly', 'once')),
  sort_order int not null default 0,
  translations jsonb not null default '{}' check (jsonb_typeof(translations) = 'object'),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
alter table public.adverts enable row level security;
revoke all on public.adverts from anon, authenticated;
grant select on public.adverts to anon;
grant select, insert, update, delete on public.adverts to authenticated;
create policy "read running" on public.adverts for select to anon, authenticated
  using ((is_published and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())) or (select public.is_staff()));
create policy "staff insert" on public.adverts for insert to authenticated with check ((select public.is_staff()));
create policy "staff update" on public.adverts for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "staff delete" on public.adverts for delete to authenticated using ((select public.is_staff()));
create trigger touch before update on public.adverts for each row execute function public.touch_updated_at();
create trigger history after insert or update or delete on public.adverts for each row execute function public.record_history();

create table public.advert_stats (
  advert_id uuid primary key references public.adverts (id) on delete cascade,
  views bigint not null default 0,
  clicks bigint not null default 0
);
alter table public.advert_stats enable row level security;
revoke all on public.advert_stats from anon, authenticated;
grant select on public.advert_stats to authenticated;
create policy "staff read" on public.advert_stats for select to authenticated using ((select public.is_staff()));

create function public.track_advert(p_id uuid, p_click boolean) returns void language sql security definer set search_path = '' as $$
  insert into public.advert_stats (advert_id, views, clicks)
  select id, case when p_click then 0 else 1 end, case when p_click then 1 else 0 end from public.adverts where id = p_id and is_published
  on conflict (advert_id) do update set views = advert_stats.views + excluded.views, clicks = advert_stats.clicks + excluded.clicks;
$$;

-- ───────────── Sending e-mail: the site's server proves itself with a key ─────────────
-- api/mail.php keeps the key and the mailbox password outside the public folder; only a fingerprint is stored here.
create table public.mail_settings (
  id boolean primary key default true check (id),
  key_hash text,
  login_code boolean not null default false, -- turned on by the first code that is confirmed
  last_notice timestamptz not null default now()
);
insert into public.mail_settings default values;
create table public.login_codes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null,
  code_hash text not null,
  attempts int not null default 0,
  created_at timestamptz not null default now()
);
create index login_codes_user_idx on public.login_codes (user_id, created_at desc);
create table public.trusted_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.message_replies (
  id uuid primary key default gen_random_uuid(),
  table_name text not null check (table_name in ('contact_messages', 'prayer_requests', 'join_requests', 'donations')),
  row_id uuid not null,
  to_email text not null,
  subject text not null check (char_length(subject) between 1 and 200),
  body text not null check (char_length(body) between 1 and 10000),
  status text not null default 'envoi' check (status in ('envoi', 'envoye', 'echec')),
  sent_by uuid references auth.users (id) on delete set null,
  sent_by_name text,
  created_at timestamptz not null default now()
);
create index message_replies_row_idx on public.message_replies (table_name, row_id, created_at);
do $$
declare t text;
begin
  foreach t in array array['mail_settings','login_codes','trusted_sessions','message_replies'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
grant select on public.message_replies to authenticated;
create policy "admin read" on public.message_replies for select to authenticated using ((select public.is_admin()));

-- Deleting what someone confided also deletes the answers to it.
create function public.forget_replies() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from public.message_replies where table_name = tg_table_name and row_id = old.id; return null; end $$;
create trigger forget_replies after delete on public.contact_messages for each row execute function public.forget_replies();
create trigger forget_replies after delete on public.prayer_requests for each row execute function public.forget_replies();
create trigger forget_replies after delete on public.join_requests for each row execute function public.forget_replies();
create trigger forget_replies after delete on public.donations for each row execute function public.forget_replies();

-- ───────────── Second step of the login ─────────────
create function public.current_session() returns uuid language sql stable set search_path = '' as $$ select nullif((select auth.jwt()) ->> 'session_id', '')::uuid $$;
create function public.second_step_done() returns boolean language sql stable security definer set search_path = '' as $$
  select not coalesce((select login_code from public.mail_settings), false)
    or exists (select 1 from public.trusted_sessions where session_id = public.current_session() and user_id = (select auth.uid()) and created_at > now() - interval '7 days')
$$;
-- Every access rule already goes through these two functions.
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('editor', 'admin')) and public.second_step_done()
$$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin') and public.second_step_done()
$$;

/* What the admin screen has to show: the dashboard, or the code first. */
create function public.admin_access() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('ok', public.is_staff(), 'login_code', login_code, 'mail', key_hash is not null) from public.mail_settings
$$;

create function public.mailer_key_ok(p_key text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mail_settings where key_hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex'))
$$;
create function public.register_mailer(p_key_hash text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_key_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid key' using errcode = '22023'; end if;
  update public.mail_settings set key_hash = p_key_hash;
end $$;

/* Called by the server only: the browser never sees the code. */
create function public.create_login_code(p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles;
  ses uuid := public.current_session();
  code text;
begin
  if not public.mailer_key_ok(p_key) then raise exception 'not authorized' using errcode = '42501'; end if;
  select * into me from public.profiles where id = (select auth.uid()) and role in ('editor', 'admin') for update;
  if me.id is null or ses is null then raise exception 'not authorized' using errcode = '42501'; end if;
  if exists (select 1 from public.login_codes where user_id = me.id and created_at > now() - interval '30 seconds')
    or (select count(*) from public.login_codes where user_id = me.id and created_at > now() - interval '1 hour') >= 8
  then raise exception 'too many codes' using errcode = '54000'; end if;
  delete from public.login_codes where created_at < now() - interval '1 day';
  code := lpad((('x' || substr(encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')), 'hex'), 1, 12))::bit(48)::bigint % 1000000)::text, 6, '0');
  insert into public.login_codes (user_id, session_id, code_hash) values (me.id, ses, encode(sha256(convert_to(ses || code, 'UTF8')), 'hex'));
  return jsonb_build_object('code', code, 'email', (select email from auth.users where id = me.id), 'name', me.full_name);
end $$;

/* Returns false on a wrong code; five attempts per code, ten minutes. */
create function public.confirm_login_code(p_code text) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  ses uuid := public.current_session();
  c public.login_codes;
begin
  select * into c from public.login_codes where user_id = (select auth.uid()) and session_id = ses order by id desc limit 1 for update;
  if c.id is null or c.attempts >= 5 or c.created_at < now() - interval '10 minutes' then return false; end if;
  if c.code_hash <> encode(sha256(convert_to(ses || p_code, 'UTF8')), 'hex') then
    update public.login_codes set attempts = attempts + 1 where id = c.id;
    return false;
  end if;
  update public.login_codes set attempts = 5 where id = c.id; -- used once
  delete from public.trusted_sessions where created_at < now() - interval '7 days';
  insert into public.trusted_sessions (session_id, user_id) values (ses, c.user_id) on conflict (session_id) do update set created_at = now();
  -- From the first success on, everyone in the team needs a code.
  update public.mail_settings set login_code = true where not login_code and exists (select 1 from public.profiles where id = c.user_id and role = 'admin');
  return true;
end $$;

-- ───────────── Replies and notices ─────────────
create function public.prepare_reply(p_key text, p_table text, p_id uuid, p_subject text, p_body text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; mail text; reply uuid;
begin
  if not public.is_admin() or not public.mailer_key_ok(p_key) then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_table not in ('contact_messages', 'prayer_requests', 'join_requests', 'donations') then raise exception 'invalid table' using errcode = '22023'; end if;
  execute format('select to_jsonb(x) from public.%I x where id = $1', p_table) into r using p_id;
  mail := trim(coalesce(r ->> 'email', r ->> 'contact', ''));
  if mail !~* '^[^@\s<>,;"]+@[^@\s<>,;"]+\.[^@\s<>,;"]+$' then raise exception 'no address' using errcode = '22023'; end if;
  insert into public.message_replies (table_name, row_id, to_email, subject, body, sent_by, sent_by_name)
  values (p_table, p_id, mail, p_subject, p_body, (select auth.uid()), (select coalesce(nullif(full_name, ''), email) from public.profiles where id = (select auth.uid())))
  returning id into reply;
  return jsonb_build_object('id', reply, 'to', mail, 'message', r ->> 'message', 'date', r ->> 'created_at');
end $$;
create function public.finish_reply(p_key text, p_id uuid, p_ok boolean) returns void language plpgsql security definer set search_path = '' as $$
declare r public.message_replies;
begin
  if not public.is_admin() or not public.mailer_key_ok(p_key) then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.message_replies set status = case when p_ok then 'envoye' else 'echec' end where id = p_id returning * into r;
  if p_ok and r.table_name <> 'donations' then
    execute format('update public.%I set status = ''traite'' where id = $1 and status in (''nouveau'', ''en_cours'')', r.table_name) using r.row_id;
  end if;
end $$;

/* Tells the administrators that something arrived, without its content; at most every five minutes. */
create function public.claim_notice(p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare since timestamptz; n jsonb;
begin
  if not public.mailer_key_ok(p_key) then raise exception 'not authorized' using errcode = '42501'; end if;
  select last_notice into since from public.mail_settings for update;
  if since > now() - interval '5 minutes' then return null; end if;
  since := greatest(since, now() - interval '1 day');
  n := jsonb_build_object(
    'contact_messages', (select count(*) from public.contact_messages where created_at > since), 'prayer_requests', (select count(*) from public.prayer_requests where created_at > since),
    'join_requests', (select count(*) from public.join_requests where created_at > since), 'donations', (select count(*) from public.donations where created_at > since));
  if not exists (select 1 from jsonb_each_text(n) where value <> '0') then return null; end if;
  update public.mail_settings set last_notice = now();
  return jsonb_build_object('counts', n, 'to', (select jsonb_agg(email) from public.profiles where role = 'admin'));
end $$;

revoke execute on all functions in schema public from public;
revoke execute on function public.mailer_key_ok(text), public.forget_replies() from anon, authenticated;
revoke execute on function public.register_mailer(text), public.create_login_code(text), public.confirm_login_code(text), public.prepare_reply(text, text, uuid, text, text), public.finish_reply(text, uuid, boolean), public.admin_access() from anon;
grant execute on function public.register_mailer(text), public.create_login_code(text), public.confirm_login_code(text), public.prepare_reply(text, text, uuid, text, text), public.finish_reply(text, uuid, boolean), public.admin_access() to authenticated;
grant execute on function public.track_advert(uuid, boolean), public.claim_notice(text), public.is_staff(), public.is_admin(), public.second_step_done(), public.current_session() to anon, authenticated;
