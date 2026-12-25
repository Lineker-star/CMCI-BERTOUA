\set ON_ERROR_STOP on
create function pg_temp.denied(q text) returns void language plpgsql as $$
begin
  begin execute q; exception when insufficient_privilege then return; end;
  raise exception 'should be denied: %', q;
end $$;
create function pg_temp.eq(q text, expected bigint) returns void language plpgsql as $$
declare got bigint; begin execute q into got; if got is distinct from expected then raise exception '% -> %, expected %', q, got, expected; end if; end $$;
create function pg_temp.affects(q text, expected bigint) returns void language plpgsql as $$
declare got bigint; begin execute q; get diagnostics got = row_count; if got <> expected then raise exception '% touched %, expected %', q, got, expected; end if; end $$;

insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000001', 'member@test', '{"full_name":"Membre","role":"admin"}'),
 ('00000000-0000-0000-0000-000000000002', 'editor@test', '{}'),
 ('00000000-0000-0000-0000-000000000003', 'admin@test', '{}');
select pg_temp.eq('select count(*) from profiles where role = ''member''', 3); -- signup metadata cannot set the role
update profiles set role = 'editor' where email = 'editor@test';
update profiles set role = 'admin' where email = 'admin@test';
select pg_temp.eq('select count(*) from centres', 49);
update posts set is_published = false where slug = 'la-priere-qui-transforme-les-nations';
select pg_temp.eq('select count(*) from pages', 17);
select pg_temp.eq($$select count(*) from posts where translations -> 'ko' ->> 'title' is not null$$, 6);
select pg_temp.eq($$select count(*) from pages where title ? 'ar' and title ? 'zh'$$, 17);
select pg_temp.eq('select count(*) from content_history', 0); -- migrations leave no trace
update pages set is_published = false where slug = 'dons';

-- Visitor
set role anon;
select pg_temp.eq('select count(*) from posts', 5);
select pg_temp.denied('update posts set title = ''x''');
select pg_temp.denied('delete from centres');
select pg_temp.denied('select * from profiles');
select pg_temp.denied('select * from contact_messages');
select pg_temp.denied('select * from prayer_requests');
select pg_temp.denied('select * from newsletter_subscribers');
select pg_temp.affects($$insert into contact_messages (first_name, email, recipient, message) values ('A', 'a@b.cm', 'Administration', 'Bonjour')$$, 1);
select pg_temp.affects($$insert into prayer_requests (subject, message) values ('Santé', 'Priez pour moi')$$, 1);
select pg_temp.affects($$insert into newsletter_subscribers (email) values ('a@b.cm')$$, 1);
select pg_temp.denied($$insert into prayer_requests (subject, message, status) values ('x', 'xx', 'traite')$$);
select pg_temp.denied($$insert into donations (full_name, phone, amount_xaf, purpose, status) values ('A', '12345', 1000, 'Dîme', 'confirme')$$);
select pg_temp.denied($$insert into prayer_requests (subject, message, user_id) values ('x', 'xx', '00000000-0000-0000-0000-000000000001')$$);
select pg_temp.denied($$select set_user_role('00000000-0000-0000-0000-000000000001', 'admin')$$);
select pg_temp.denied($$insert into storage.objects (bucket_id, name) values ('media', 'x')$$);
select pg_temp.eq('select count(*) from pages', 16); -- the hidden page is not listed
select pg_temp.denied('update pages set sort_order = 1');
select pg_temp.denied('delete from sections');
select pg_temp.denied($$insert into nav_items (label, href) values ('{"fr":"x"}', '/')$$);
select pg_temp.denied($$insert into ui_texts (slug, value) values ('x', '{}')$$);
select pg_temp.denied('select * from content_history');
reset role;

-- Member
select set_config('request.uid', '00000000-0000-0000-0000-000000000001', false);
set role authenticated;
select pg_temp.eq('select count(*) from profiles', 1);
select pg_temp.eq('select count(*) from posts', 5);
select pg_temp.eq('select count(*) from prayer_requests', 0);
select pg_temp.affects($$update profiles set phone = '123'$$, 1);
select pg_temp.denied($$update profiles set role = 'admin'$$);
select pg_temp.denied($$select set_user_role('00000000-0000-0000-0000-000000000001', 'admin')$$);
select pg_temp.affects($$insert into donations (full_name, phone, amount_xaf, purpose, user_id) values ('M', '12345', 5000, 'Dîme', auth.uid())$$, 1);
select pg_temp.eq('select count(*) from donations', 1);
select pg_temp.affects($$update donations set status = 'confirme'$$, 0);
select pg_temp.affects($$update posts set title = 'x'$$, 0);
select pg_temp.denied($$insert into storage.objects (bucket_id, name) values ('media', 'x')$$);
select pg_temp.affects('update sections set sort_order = 1', 0);
select pg_temp.denied($$insert into sections (page, type) values ('contact', 'text')$$);
select pg_temp.eq('select count(*) from content_history', 0);
reset role;

-- Editor: content yes, confidential requests no
select set_config('request.uid', '00000000-0000-0000-0000-000000000002', false);
set role authenticated;
select pg_temp.eq('select count(*) from posts', 6);
select pg_temp.affects($$update posts set title = title$$, 6);
select pg_temp.affects($$insert into storage.objects (bucket_id, name) values ('media', 'x')$$, 1);
select pg_temp.eq('select count(*) from prayer_requests', 0);
select pg_temp.eq('select count(*) from contact_messages', 0);
select pg_temp.eq('select count(*) from newsletter_subscribers', 0);
select pg_temp.eq('select count(*) from profiles', 1);
select pg_temp.affects($$insert into pages (slug, title) values ('essai', '{"fr":"Essai"}')$$, 1);
select pg_temp.affects($$insert into sections (page, type, content) values ('essai', 'text', '{"title":{"fr":"Un"}}')$$, 1);
select pg_temp.affects($$update sections set content = '{"title":{"fr":"Deux"}}' where page = 'essai'$$, 1);
select pg_temp.eq($$select count(*) from content_history where table_name = 'sections' and before -> 'content' -> 'title' ->> 'fr' = 'Un'$$, 1);
select pg_temp.affects($$update sections set content = jsonb_build_object('n', 0) where page = 'essai'$$, 1);
do $$ begin for i in 1..30 loop update sections set content = jsonb_build_object('n', i) where page = 'essai'; end loop; end $$;
select pg_temp.eq($$select count(*) from content_history where table_name = 'sections'$$, 20); -- older versions are dropped
select pg_temp.denied($$delete from pages where slug = 'contact'$$);
select pg_temp.denied($$update pages set slug = 'autre' where slug = 'contact'$$);
select pg_temp.denied('delete from content_history');
select pg_temp.affects($$delete from pages where slug = 'essai'$$, 1);
select pg_temp.eq($$select count(*) from sections where page = 'essai'$$, 0);
reset role;

-- Admin
select set_config('request.uid', '00000000-0000-0000-0000-000000000003', false);
set role authenticated;
select pg_temp.eq('select count(*) from profiles', 3);
select pg_temp.eq('select count(*) from donations', 1);
select pg_temp.affects($$update prayer_requests set status = 'traite'$$, 1);
select set_user_role('00000000-0000-0000-0000-000000000001', 'editor');
select pg_temp.eq('select count(*) from profiles where role = ''editor''', 2);
reset role;

-- Flood protection: the 30th insert in a minute passes, the next one does not
insert into prayer_requests (subject, message) select 'x', 'xx' from generate_series(1, 29);
do $$ begin
  begin insert into prayer_requests (subject, message) values ('x', 'xx'); exception when program_limit_exceeded then return; end;
  raise exception 'throttle did not trigger';
end $$;
\echo RLS TESTS PASSED
