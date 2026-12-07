\set ON_ERROR_STOP on
\ir helpers.sql
begin;
insert into auth.users(id,email) values ('14000000-0000-0000-0000-000000000001','module14-user@example.test'),('14000000-0000-0000-0000-000000000002','module14-mod@example.test'),('14000000-0000-0000-0000-000000000003','module14-admin@example.test');
insert into public.user_roles(user_id,role) values ('14000000-0000-0000-0000-000000000002','moderator'),('14000000-0000-0000-0000-000000000003','admin');
set local role authenticated;
select set_config('request.jwt.claim.sub','14000000-0000-0000-0000-000000000002',true);
select pg_temp.denied($q$insert into public.announcements(title_en,title_hi,body_en,body_hi) values ('Test','Test','Test','Test')$q$,'42501','moderator cannot create announcements');
select pg_temp.denied($q$select public.set_user_role(auth.uid(),'admin',true)$q$,'42501','moderator cannot escalate');
select pg_temp.ok((select count(*)=0 from public.audit_logs),'moderator cannot read audit');
select set_config('request.jwt.claim.sub','14000000-0000-0000-0000-000000000001',true);
select pg_temp.denied($q$select public.admin_list_users()$q$,'42501','ordinary user cannot list users');
select set_config('request.jwt.claim.sub','14000000-0000-0000-0000-000000000003',true);
insert into public.announcements(title_en,title_hi,body_en,body_hi) values ('Module14','Module14','Test body','Test body');
update public.announcements set is_published=true where title_en='Module14';
update public.announcements set body_en='Edited body' where title_en='Module14';
select pg_temp.ok((select not is_published from public.announcements where title_en='Module14'),'editing resets publication');
select pg_temp.ok((select count(*)>=3 from public.audit_logs where actor_id=auth.uid() and table_name='announcements'),'privileged changes audited');
select pg_temp.denied('delete from public.audit_logs','42501','admin cannot delete audit');
rollback;
