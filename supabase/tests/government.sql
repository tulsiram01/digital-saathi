\set ON_ERROR_STOP on
\ir helpers.sql
\set b '''20000000-0000-0000-0000-00000000000b'''
\set m '''20000000-0000-0000-0000-00000000000c'''
\set d '''20000000-0000-0000-0000-00000000000d'''
create function pg_temp.login(who uuid) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', coalesce(who::text, ''), false) $$;

insert into auth.users (id, email) values (:b, 'gb@example.test'), (:m, 'gm@example.test'), (:d, 'gd@example.test');
insert into public.user_roles (user_id, role) values (:d, 'admin'), (:m, 'moderator');
select id as aadhaar from public.service_categories where slug = 'gov-aadhaar' \gset
select id as pan from public.service_categories where slug = 'gov-pan' \gset

-- ---------- structure ----------
select pg_temp.ok((select count(*) = 10 and bool_and(is_published) from public.service_categories c
  where parent_id = (select id from public.service_categories where slug = 'government')), 'ten government sub-categories exist');
select pg_temp.denied($q$insert into public.service_categories (slug, name_en, name_hi, parent_id)
  select 'too-deep', 'Too deep', 'बहुत गहरा', id from public.service_categories where slug = 'gov-pan'$q$, '23514', 'sub-categories cannot nest');
select pg_temp.denied($q$update public.service_categories set parent_id = (select id from public.service_categories where slug = 'health')
  where slug = 'government'$q$, '23514', 'a category with children cannot become a child');

-- ---------- official URL rule ----------
select pg_temp.ok(private.is_official_url('https://uidai.gov.in/'), 'gov.in accepted');
select pg_temp.ok(private.is_official_url('https://services.india.gov.in/path?x=1#a'), 'subdomain, path, query accepted');
select pg_temp.ok(private.is_official_url('https://example.nic.in:8443/a'), 'nic.in with port accepted');
select pg_temp.ok(not private.is_official_url('http://uidai.gov.in/'), 'plain http rejected');
select pg_temp.ok(not private.is_official_url('https://uidai.gov.in@evil.test/'), 'userinfo trick rejected');
select pg_temp.ok(not private.is_official_url('https://gov.in.evil.test/'), 'look-alike suffix rejected');
select pg_temp.ok(not private.is_official_url('https://evilgov.in/'), 'name ending in gov.in without a dot rejected');
select pg_temp.ok(not private.is_official_url('https://example.com/'), 'non-government domain rejected');
select pg_temp.ok(not private.is_official_url('https://a.gov.in/a b'), 'whitespace rejected');
select pg_temp.ok(not private.is_official_url('javascript:alert(1)'), 'script URL rejected');
select pg_temp.ok(not private.is_official_url(null), 'null rejected');

-- ---------- checklist rule ----------
select pg_temp.ok(private.valid_documents('[]') and private.valid_documents('[{"en":"Photo ID","hi":"फ़ोटो पहचान पत्र"}]'), 'valid checklist accepted');
select pg_temp.ok(not private.valid_documents('{"en":"x"}') and not private.valid_documents('["text"]')
  and not private.valid_documents('[{"en":"Photo ID"}]') and not private.valid_documents('[{"en":"x","hi":"y"}]')
  and not private.valid_documents('[{"en":1,"hi":"ab"}]') and not private.valid_documents(null), 'malformed checklists rejected');
select pg_temp.ok(not private.valid_documents((select jsonb_agg(jsonb_build_object('en', 'Item ' || i, 'hi', 'वस्तु ' || i)) from generate_series(1, 31) i)), 'more than 30 items rejected');

-- ---------- moderator: drafts and submission ----------
set role authenticated;
select pg_temp.login(:m);
select pg_temp.denied(format($q$insert into public.services (category_id, name_en, name_hi, official_url) values (%L, 'Svc', 'सेवा', 'https://example.com')$q$, :'aadhaar'),
  '23514', 'non-official link rejected');
select pg_temp.denied(format($q$insert into public.services (category_id, name_en, name_hi, source_url) values (%L, 'Svc', 'सेवा', 'http://example.gov.in')$q$, :'aadhaar'),
  '23514', 'non-https source rejected');
select pg_temp.denied(format($q$insert into public.services (category_id, name_en, name_hi, required_documents) values (%L, 'Svc', 'सेवा', '[{"en":"x"}]')$q$, :'aadhaar'),
  '23514', 'malformed checklist rejected');
select pg_temp.denied(format($q$insert into public.services (category_id, name_en, name_hi, status) values (%L, 'Svc', 'सेवा', 'published')$q$, :'aadhaar'),
  '42501', 'client cannot choose status on insert');
select pg_temp.denied(format($q$insert into public.services (category_id, name_en, name_hi, verified_at) values (%L, 'Svc', 'सेवा', now())$q$, :'aadhaar'),
  '42501', 'client cannot set verification on insert');
insert into public.services (category_id, name_en, name_hi, description_en, description_hi)
  values (:'aadhaar', 'Update details', 'विवरण अपडेट', 'Test description', 'परीक्षण विवरण') returning id as svc \gset
select pg_temp.ok((select status = 'draft' and not is_published from public.services where id = :'svc'), 'new service is a draft');
select pg_temp.denied(format($q$update public.services set status = 'published' where id = %L$q$, :'svc'), '42501', 'client cannot write status');
select pg_temp.denied(format($q$update public.services set is_published = true where id = %L$q$, :'svc'), '42501', 'client cannot write is_published');
select pg_temp.denied(format($q$update public.services set approved_at = now() where id = %L$q$, :'svc'), '42501', 'client cannot write approval');
select pg_temp.denied(format($q$select public.service_transition(%L, 'in_review')$q$, :'svc'), '23514', 'incomplete service cannot be submitted');
update public.services set official_url = 'https://example.gov.in/apply', source_url = 'https://example.gov.in/rules',
  source_name = 'Test Ministry', eligibility_en = 'Test eligibility', eligibility_hi = 'परीक्षण पात्रता',
  required_documents = '[{"en":"Photo ID","hi":"फ़ोटो पहचान पत्र"}]' where id = :'svc';
select pg_temp.ok(public.service_transition(:'svc', 'in_review', 'Ready') = 'in_review', 'moderator submits for review');
select pg_temp.denied(format($q$select public.service_transition(%L, 'approved')$q$, :'svc'), '42501', 'moderator cannot approve');
select pg_temp.denied(format($q$select public.service_transition(%L, 'published')$q$, :'svc'), '55000', 'review cannot jump to published');
update public.services set source_name = 'Test Ministry (edited)' where id = :'svc';
select pg_temp.ok((select status = 'draft' from public.services where id = :'svc'), 'editing an item in review sends it back to draft');
select pg_temp.ok(pg_temp.affected('delete from public.services') = 0, 'moderator cannot delete');
select pg_temp.ok((select count(*) = 0 from public.search_services()), 'drafts are not in public search even for staff');
select pg_temp.ok((select count(*) = 1 from public.service_reviews where service_id = :'svc'), 'review history is readable by staff');

-- ---------- admin: approve, publish, edit, archive ----------
select pg_temp.login(:d);
select pg_temp.ok(public.service_transition(:'svc', 'in_review') = 'in_review', 'resubmitted');
select pg_temp.denied(format($q$select public.service_transition(%L, 'published')$q$, :'svc'), '55000', 'admin cannot publish without approval');
select pg_temp.denied(format($q$select public.service_transition(%L, 'nonsense')$q$, :'svc'), '22023', 'unknown status rejected');
select pg_temp.denied($q$select public.service_transition(gen_random_uuid(), 'in_review')$q$, 'P0002', 'unknown service rejected');
select pg_temp.ok(public.service_transition(:'svc', 'approved', 'Checked against the source') = 'approved', 'admin approves');
select pg_temp.ok((select verified_by = :d and verified_at > now() - interval '1 minute' and approved_at is not null and not is_published
  from public.services where id = :'svc'), 'approval records who and when, and is not yet public');
select pg_temp.ok(public.service_transition(:'svc', 'published') = 'published', 'admin publishes');
select pg_temp.ok((select is_published and published_at is not null from public.services where id = :'svc'), 'published flag follows status');

select pg_temp.login(null);
set role anon;
select pg_temp.ok((select count(*) = 1 from public.search_services()), 'visitor sees the published service');
select pg_temp.ok((select count(*) = 1 from public.search_services('UPDATE')), 'search is case-insensitive');
select pg_temp.ok((select count(*) = 1 from public.search_services('विवरण')), 'search matches Hindi text');
select pg_temp.ok((select count(*) = 1 from public.search_services('test eligibility')), 'search matches eligibility text');
select pg_temp.ok((select count(*) = 0 from public.search_services('%')) and (select count(*) = 0 from public.search_services('_')), 'wildcards are literal');
select pg_temp.ok((select count(*) = 1 from public.search_services(null, 'gov-aadhaar')) and (select count(*) = 0 from public.search_services(null, 'gov-pan')),
  'category filter works');
select pg_temp.ok((select count(*) = 1 from public.search_services(null, 'government')), 'parent category includes its sub-categories');
select pg_temp.ok((select count(*) = 0 from public.search_services('nothing-matches-this')), 'no match returns nothing');
select pg_temp.denied(format($q$select public.service_transition(%L, 'archived')$q$, :'svc'), '42501', 'visitor cannot change status');
select pg_temp.denied('select * from public.service_reviews', '42501', 'visitor cannot read review history');

select pg_temp.login(:b);
set role authenticated;
select pg_temp.denied(format($q$select public.service_transition(%L, 'archived')$q$, :'svc'), '42501', 'ordinary user cannot change status');
select pg_temp.ok((select count(*) = 0 from public.service_reviews), 'ordinary user cannot read review history');
insert into public.bookmarks (service_id) values (:'svc');
select pg_temp.ok((select count(*) = 1 from public.bookmarks), 'user bookmarks a published service');
delete from public.bookmarks where service_id = :'svc';
select pg_temp.ok((select count(*) = 0 from public.bookmarks), 'user removes the bookmark');

select pg_temp.login(:d);
select pg_temp.denied($q$insert into public.service_reviews (service_id, from_status, to_status) select id, 'draft', 'published' from public.services$q$, '42501', 'review history cannot be written directly');
update public.services set eligibility_en = 'Changed after publishing' where id = :'svc';
select pg_temp.ok((select status = 'draft' and not is_published and verified_at is null and approved_at is null and published_at is null
  from public.services where id = :'svc'), 'editing published content withdraws it until re-approved');
select pg_temp.ok((select count(*) = 0 from public.search_services()), 'withdrawn service leaves public search');
select pg_temp.ok(public.service_transition(:'svc', 'archived') = 'archived', 'admin archives');
select pg_temp.denied(format($q$update public.services set name_en = 'Renamed' where id = %L$q$, :'svc'), '55000', 'archived service is read-only');
select pg_temp.ok(public.service_transition(:'svc', 'draft') = 'draft', 'admin restores an archived service to draft');
select pg_temp.ok((select archived_at is null and status = 'draft' from public.services where id = :'svc'), 'restore clears archive time');
select pg_temp.ok((select count(*) >= 6 from public.service_reviews where service_id = :'svc'), 'every transition is recorded');
select pg_temp.ok((select count(*) > 0 from public.audit_logs where table_name = 'services'), 'service changes are audited');

-- ---------- database backstops (project owner) ----------
reset role;
select pg_temp.denied(format($q$update public.services set status = 'approved' where id = %L$q$, :'svc'), '23514', 'approved rows must carry verification');
select pg_temp.denied(format($q$update public.services set status = 'published', is_published = false where id = %L$q$, :'svc'), '23514', 'status and flag cannot disagree');
update public.services set status = 'archived', archived_at = now() where id = :'svc';
set role authenticated;
select pg_temp.login(:d);
delete from public.services where id = :'svc';
select pg_temp.ok((select count(*) = 0 from public.services where id = :'svc'), 'admin can delete an archived service');
