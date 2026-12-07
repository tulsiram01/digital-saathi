\set ON_ERROR_STOP on
\ir helpers.sql
select pg_temp.ok((select count(*) = 9 from public.service_categories where slug <> 'test' and parent_id is null), 'nine top-level categories are seeded');
insert into public.service_categories (slug, name_en, name_hi) values ('hidden', 'Zebra hidden', 'छिपा हुआ');
insert into public.knowledge_articles (slug, title_en, title_hi, body_en, body_hi, is_published) values
  ('zebra-live', 'Zebra guide', 'ज़ेबरा मार्गदर्शिका', 'Body', 'विवरण', true),
  ('zebra-draft', 'Zebra draft', 'ज़ेबरा मसौदा', 'Body', 'विवरण', false);
insert into auth.users (id, email) values ('40000000-0000-0000-0000-000000000001', 'staff@example.test');
insert into public.user_roles (user_id, role) values ('40000000-0000-0000-0000-000000000001', 'admin');

set role anon;
select pg_temp.ok((select array_agg(slug) = array['zebra-live'] from public.search_content('ZEBRA')), 'visitor search ignores case and drafts');
select pg_temp.ok((select count(*) >= 1 from public.search_content('सरकारी')), 'Hindi search works');
select pg_temp.ok((select count(*) = 0 from public.search_content('a')), 'one-letter search returns nothing');
select pg_temp.ok((select count(*) = 0 from public.search_content('%%')), 'wildcards are treated as text');
select pg_temp.ok((select count(*) = 0 from public.search_content(null)), 'null term is safe');
select pg_temp.ok((select count(*) = 1 from public.search_content('an', 1)), 'result limit is applied');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '40000000-0000-0000-0000-000000000001', false);
select pg_temp.ok((select array_agg(slug) = array['zebra-live'] from public.search_content('zebra')), 'staff search also excludes drafts');
