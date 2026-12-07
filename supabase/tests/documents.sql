\set ON_ERROR_STOP on
\ir helpers.sql
begin;
insert into auth.users(id,email) values ('10000000-0000-0000-0000-000000000010','doc-a@example.test'),('10000000-0000-0000-0000-000000000011','doc-b@example.test');
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000010',true);
insert into public.documents(title,category,expires_on,reminder_enabled) values ('Licence','licence','2027-01-01',true) returning id as doc \gset
select pg_temp.ok((select count(*)=1 from public.reminders where document_id=:'doc'), 'linked reminder created');
update public.documents set expires_on='2027-02-01' where id=:'doc';
select pg_temp.ok((select remind_at='2027-01-02 00:00:00+05:30'::timestamptz from public.reminders where document_id=:'doc'), 'reminder rescheduled');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000011',true);
select pg_temp.ok((select count(*)=0 from public.documents where id=:'doc'), 'other user cannot read');
select pg_temp.ok(pg_temp.affected(format('update public.documents set title=''changed'' where id=%L',:'doc'))=0,'other user cannot edit');
select pg_temp.ok(pg_temp.affected(format('delete from public.documents where id=%L',:'doc'))=0,'other user cannot delete');
select pg_temp.denied(format('insert into public.reminders(document_id,title,remind_at) values(%L,''x'',now())',:'doc'),'23503','cross-owner reminder denied');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000010',true);
update public.documents set reminder_enabled=false where id=:'doc';
select pg_temp.ok((select count(*)=0 from public.reminders where document_id=:'doc'),'disable removes reminder');
update public.documents set reminder_enabled=true where id=:'doc';
delete from public.documents where id=:'doc';
select pg_temp.ok((select count(*)=0 from public.reminders where document_id=:'doc'),'delete cascades reminder');
select pg_temp.denied($q$insert into public.documents(title,reminder_enabled) values('x',true)$q$,'23514','reminder requires expiry');
rollback;
