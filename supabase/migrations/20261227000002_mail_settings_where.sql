-- Supabase refuses an update without a "where" when it comes from the site.
create or replace function public.register_mailer(p_key_hash text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_key_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid key' using errcode = '22023'; end if;
  update public.mail_settings set key_hash = p_key_hash where id;
end $$;
create or replace function public.claim_notice(p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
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
  update public.mail_settings set last_notice = now() where id;
  return jsonb_build_object('counts', n, 'to', (select jsonb_agg(email) from public.profiles where role = 'admin'));
end $$;
