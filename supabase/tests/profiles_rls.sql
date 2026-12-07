\set ON_ERROR_STOP on

\ir helpers.sql

insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', '{"full_name":"Asha","preferred_language":"en"}'),
  ('00000000-0000-0000-0000-00000000000b', '{"full_name":"x","preferred_language":"fr"}');

select pg_temp.ok((select count(*) = 2 from public.profiles), 'trigger creates a profile per user');
select pg_temp.ok((select full_name is null and preferred_language = 'hi' from public.profiles
  where id = '00000000-0000-0000-0000-00000000000b'), 'invalid sign-up metadata is dropped');

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';

select pg_temp.ok((select count(*) = 1 and bool_and(full_name = 'Asha') from public.profiles), 'user reads only own row');
select pg_temp.ok(pg_temp.affected($q$update public.profiles set district = 'Patna' where id = '00000000-0000-0000-0000-00000000000a'$q$) = 1, 'user updates own row');
select pg_temp.ok(pg_temp.affected($q$update public.profiles set district = 'Hack' where id = '00000000-0000-0000-0000-00000000000b'$q$) = 0, 'user cannot update another row');
select pg_temp.denied($q$insert into public.profiles (id) values ('00000000-0000-0000-0000-00000000000b')$q$, '42501', 'user cannot insert for another id');
select pg_temp.denied($q$delete from public.profiles$q$, '42501', 'delete is not granted');
select pg_temp.denied($q$update public.profiles set created_at = now()$q$, '42501', 'created_at is not writable');
select pg_temp.denied($q$update public.profiles set id = '00000000-0000-0000-0000-00000000000b'$q$, '42501', 'id is not writable');
select pg_temp.denied($q$update public.profiles set phone = '12345'$q$, '23514', 'invalid phone rejected');
select pg_temp.denied($q$update public.profiles set preferred_language = 'fr'$q$, '23514', 'unknown language rejected');
select pg_temp.denied($q$update public.profiles set full_name = ' '$q$, '23514', 'blank name rejected');

reset role;
set role anon;
set request.jwt.claim.sub = '';
select pg_temp.denied($q$select * from public.profiles$q$, '42501', 'anonymous cannot read');
select pg_temp.denied($q$insert into public.profiles (id) values (gen_random_uuid())$q$, '42501', 'anonymous cannot insert');

reset role;
-- A missing profile (the empty state) can be created by its owner.
delete from public.profiles where id = '00000000-0000-0000-0000-00000000000a';
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select pg_temp.ok(pg_temp.affected($q$insert into public.profiles (id, full_name, preferred_language) values ('00000000-0000-0000-0000-00000000000a', 'Asha', 'hi')$q$) = 1, 'owner can create a missing profile');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.ok((select count(*) = 1 from public.profiles), 'deleting a user removes the profile');
