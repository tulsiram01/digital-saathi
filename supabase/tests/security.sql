\set ON_ERROR_STOP on
\ir helpers.sql
\set a '''10000000-0000-0000-0000-00000000000a'''
\set b '''10000000-0000-0000-0000-00000000000b'''
\set m '''10000000-0000-0000-0000-00000000000c'''
\set d '''10000000-0000-0000-0000-00000000000d'''
create function pg_temp.login(who uuid) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', coalesce(who::text, ''), false) $$;

-- ---------- structure ----------
select pg_temp.ok((select count(*) > 0 and bool_and(relrowsecurity) from pg_class
  where relnamespace = 'public'::regnamespace and relkind = 'r'), 'all public tables have RLS enabled');
select pg_temp.ok(not exists (select 1 from pg_class c, unnest(array['INSERT','UPDATE','DELETE','TRUNCATE']) p
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and has_table_privilege('anon', c.oid, p)),
  'anonymous has no write privilege on any table');
select pg_temp.ok(not exists (select 1 from pg_class c where c.relnamespace = 'public'::regnamespace
  and c.relkind = 'r' and has_table_privilege('authenticated', c.oid, 'TRUNCATE')), 'nobody can truncate (RLS does not cover it)');
select pg_temp.ok(not exists (
  select 1 from pg_constraint f where f.contype = 'f' and f.connamespace = 'public'::regnamespace
  and not exists (select 1 from pg_index i where i.indrelid = f.conrelid
    and (string_to_array(i.indkey::text, ' ')::int2[])[1:cardinality(f.conkey)] @> f.conkey)),
  'every foreign key has a covering index');

insert into auth.users (id, email) values (:a, 'a@example.test'), (:b, 'b@example.test'),
  (:m, 'm@example.test'), (:d, 'd@example.test');
-- Bootstrap, as the project owner would in the SQL editor.
insert into public.user_roles (user_id, role) values (:d, 'admin'), (:m, 'moderator');

-- ---------- ownership: A creates, B attacks ----------
set role authenticated;
select pg_temp.login(:a);
insert into public.study_plans (title) values ('Plan A') returning id as plan \gset
insert into public.tasks (title, study_plan_id) values ('Task A', :'plan') returning id as task \gset
insert into public.reminders (title, remind_at, task_id) values ('Rem A', now(), :'task');
insert into public.expenses (amount, category) values (10, 'food');
insert into public.budgets (month, category, amount) values ('2026-11-01', 'food', 100);
insert into public.documents (title) values ('Doc A');
insert into public.feedback (category, message) values ('bug', 'Something broke');

select pg_temp.login(:b);
do $$
declare t text; n bigint;
begin
  foreach t in array array['study_plans','tasks','reminders','expenses','budgets','documents','feedback','subjects','timetable_entries','exams','study_notes','study_sessions'] loop
    execute format('select count(*) from public.%I', t) into n;
    perform pg_temp.ok(n = 0, 'B cannot read A''s ' || t);
    perform pg_temp.ok(pg_temp.affected(format('delete from public.%I', t)) = 0, 'B cannot delete A''s ' || t);
    perform pg_temp.denied(format('update public.%I set user_id = auth.uid()', t), '42501', 'ownership of ' || t || ' is not writable');
    perform pg_temp.denied(format('insert into public.%I (user_id) values (%L)', t, '10000000-0000-0000-0000-00000000000a'),
      '42501', 'B cannot insert ' || t || ' as A');
  end loop;
end $$;
select pg_temp.ok(pg_temp.affected('update public.tasks set title = ''pwned''') = 0, 'B cannot update A''s tasks');
select pg_temp.ok(pg_temp.affected('update public.expenses set amount = 1') = 0, 'B cannot update A''s expenses');
select pg_temp.denied(format('insert into public.tasks (title, study_plan_id) values (''x'', %L)', :'plan'), '23503', 'B cannot attach a task to A''s plan');
select pg_temp.denied(format('insert into public.reminders (title, remind_at, task_id) values (''x'', now(), %L)', :'task'), '23503', 'B cannot attach a reminder to A''s task');
select pg_temp.denied($q$insert into public.documents (title, storage_path, mime_type, size_bytes) values ('x', '10000000-0000-0000-0000-00000000000a/y.pdf', 'application/pdf', 1)$q$, '42501', 'file metadata writes are disabled');
select pg_temp.denied($q$insert into public.expenses (amount, category) values (-1, 'food')$q$, '23514', 'negative expense rejected');
select pg_temp.denied($q$insert into public.budgets (month, category, amount) values ('2026-11-15', 'food', 1)$q$, '23514', 'budget month must be the first day');

-- Staff cannot browse private data.
select pg_temp.login(:d);
select pg_temp.ok((select count(*) = 0 from public.expenses) and (select count(*) = 0 from public.documents)
  and (select count(*) = 0 from public.tasks), 'admin cannot read users'' private records');
select pg_temp.ok((select count(*) = 1 from public.feedback), 'admin can read feedback');
select pg_temp.login(:m);
select pg_temp.ok(pg_temp.affected($q$update public.feedback set status = 'closed', staff_reply = 'Fixed'$q$) = 1, 'moderator can answer feedback');
select pg_temp.denied($q$update public.feedback set message = 'edited'$q$, '42501', 'staff cannot rewrite a user''s message');

-- ---------- role escalation ----------
select pg_temp.login(:b);
select pg_temp.denied($q$insert into public.user_roles (user_id, role) values (auth.uid(), 'admin')$q$, '42501', 'user cannot insert own role');
select pg_temp.denied($q$update public.user_roles set role = 'admin'$q$, '42501', 'user cannot edit roles');
select pg_temp.denied($q$select public.set_user_role(auth.uid(), 'admin', true)$q$, '42501', 'user cannot self-assign through the function');
select pg_temp.denied($q$select * from public.admin_list_users()$q$, '42501', 'user cannot list users');
select pg_temp.denied($q$select private.has_role('admin')$q$, '42501', 'role helper is not directly callable');
select pg_temp.ok((select count(*) = 0 from public.user_roles), 'user cannot see others'' roles');
select pg_temp.ok((select count(*) = 0 from public.audit_logs), 'user cannot read the audit log');
select pg_temp.denied($q$insert into public.audit_logs (action, table_name, record_id) values ('INSERT', 'x', '1')$q$, '42501', 'audit log cannot be forged');
select pg_temp.login(:m);
select pg_temp.denied($q$select public.set_user_role(auth.uid(), 'admin', true)$q$, '42501', 'moderator cannot become admin');
select pg_temp.login(:d);
select pg_temp.denied($q$delete from public.audit_logs$q$, '42501', 'admin cannot erase the audit log');
select pg_temp.denied($q$select public.set_user_role(auth.uid(), 'admin', false)$q$, 'P0001', 'last admin cannot be removed');
select public.set_user_role(:b, 'moderator', true);
select pg_temp.ok((select count(*) = 1 from public.user_roles where user_id = :b), 'admin can grant a role');
select public.set_user_role(:b, 'moderator', false);
select pg_temp.ok((select count(*) = 0 from public.user_roles where user_id = :b), 'admin can revoke a role');
select pg_temp.ok((select count(*) >= 2 from public.audit_logs where table_name = 'user_roles' and actor_id = :d), 'role changes are audited with the actor');
select pg_temp.ok((select count(*) = 1 and bool_and(total = 1) from public.admin_list_users('A@EXAMPLE')
  where email = 'a@example.test'), 'admin can search users');
select pg_temp.ok((select count(*) = 0 from public.admin_list_users('%')), 'search text is literal, not a pattern');

-- ---------- public content ----------
insert into public.service_categories (slug, name_en, name_hi, is_published)
  values ('test', 'Test only', 'केवल परीक्षण', true) returning id as category \gset
select pg_temp.denied($q$insert into public.emergency_contacts (name_en, name_hi, phone, is_published) values ('Test', 'परीक्षण', '000', true)$q$, '23514', 'unsourced contact cannot be published');
select pg_temp.denied($q$update public.emergency_contacts set verified_by = auth.uid()$q$, '42501', 'verifier cannot be chosen by the client');
insert into public.emergency_contacts (name_en, name_hi, phone, source_url, verified_at, is_published)
  values ('Test', 'परीक्षण', '000', 'https://example.test', '2000-01-01', true);
select pg_temp.ok((select verified_by = :d and verified_at > now() - interval '1 minute' from public.emergency_contacts), 'verifier and time are set by the server');
update public.emergency_contacts set phone = '001';
select pg_temp.ok((select not is_published and verified_at is null from public.emergency_contacts), 'editing withdraws a verified contact');
update public.emergency_contacts set verified_at = now(), is_published = true;
select pg_temp.ok((select is_published from public.emergency_contacts), 're-verification republishes');

select pg_temp.login(:m);
select pg_temp.denied($q$insert into public.emergency_contacts (name_en, name_hi, phone) values ('Test', 'परीक्षण', '000')$q$, '42501', 'moderator cannot add emergency contacts');
select pg_temp.denied($q$insert into public.service_categories (slug, name_en, name_hi) values ('m', 'Mod', 'मॉड')$q$, '42501', 'moderator cannot add categories');
insert into public.services (category_id, name_en, name_hi) values (:'category', 'Draft', 'मसौदा')
  returning id as draft \gset
select pg_temp.ok((select count(*) = 1 from public.services), 'moderator can create and see a draft');
select pg_temp.ok(pg_temp.affected('delete from public.services') = 0, 'moderator cannot delete content');
select pg_temp.login(:d);
insert into public.announcements (title_en, title_hi, body_en, body_hi, starts_at, is_published) values
  ('Now', 'अभी', 'Body', 'विवरण', now() - interval '1 day', true),
  ('Later', 'बाद में', 'Body', 'विवरण', now() + interval '1 day', true);

select pg_temp.login(:b);
select pg_temp.ok((select count(*) = 0 from public.services), 'user cannot see drafts');
select pg_temp.denied(format('insert into public.bookmarks (service_id) values (%L)', :'draft'), '42501', 'user cannot bookmark a draft');
select pg_temp.denied($q$insert into public.announcements (title_en, title_hi, body_en, body_hi) values ('Hi', 'हाय', 'Body', 'विवरण')$q$, '42501', 'user cannot publish content');
select pg_temp.ok(pg_temp.affected($q$update public.service_categories set name_en = 'pwned'$q$) = 0, 'user cannot edit content');
select pg_temp.ok(pg_temp.affected('delete from public.emergency_contacts') = 0, 'user cannot delete content');

reset role;
update public.services set source_url = 'https://example.gov.in', official_url = 'https://example.gov.in', source_name = 'Test Ministry' where id = :'draft';
update public.services set status = 'published', verified_at = now(), approved_at = now(), published_at = now() where id = :'draft';
set role authenticated;
select pg_temp.login(:b);
insert into public.bookmarks (service_id) values (:'draft');
select pg_temp.ok((select count(*) = 1 from public.bookmarks), 'user can bookmark published content');
select pg_temp.login(:a);
select pg_temp.ok((select count(*) = 0 from public.bookmarks), 'A cannot read B''s bookmarks');
reset role;
update public.services set status = 'draft', verified_at = null, approved_at = null, published_at = null where id = :'draft';
set role anon;
select pg_temp.login(null);
select pg_temp.ok((select count(*) = 1 from public.emergency_contacts) and (select count(*) = 1 from public.announcements)
  and (select count(*) = 0 from public.services), 'visitor sees only published, current content');
do $$
declare t text;
begin
  foreach t in array array['profiles','user_roles','audit_logs','study_plans','tasks','reminders','expenses','budgets','documents','bookmarks','feedback','subjects','timetable_entries','exams','study_notes','study_sessions'] loop
    perform pg_temp.denied(format('select * from public.%I', t), '42501', 'visitor cannot read ' || t);
  end loop;
end $$;
select pg_temp.denied($q$select public.set_user_role(gen_random_uuid(), 'admin', true)$q$, '42501', 'visitor cannot call role function');
select pg_temp.denied($q$select * from public.admin_list_users()$q$, '42501', 'visitor cannot list users');

reset role;
-- Deleting accounts (including a verifier and role holder) must not be blocked.
select pg_temp.login(:d);
delete from auth.users where id in (:a, :d);
select pg_temp.ok((select count(*) = 0 from public.tasks) and (select count(*) = 0 from public.expenses), 'account deletion removes private data');
select pg_temp.ok((select count(*) = 0 from public.emergency_contacts c where c.verified_by is not null
  and not exists (select 1 from auth.users u where u.id = c.verified_by)), 'no dangling verifier after account deletion');
select pg_temp.ok((select count(*) > 0 and not bool_or(coalesce(new_data ? 'message', false)) from public.audit_logs
  where table_name = 'feedback'), 'audit log does not copy feedback text');
