\ir helpers.sql
begin;
insert into auth.users(id,email) values ('17000000-0000-0000-0000-000000000001','qa-a@example.test'),('17000000-0000-0000-0000-000000000002','qa-b@example.test');
insert into public.notifications(user_id,event_key,kind,title_hi,title_en) values ('17000000-0000-0000-0000-000000000001','qa17','tasks','test','test') returning id as nid \gset
select pg_temp.denied(format('insert into public.notification_deliveries(notification_id,user_id,channel,target) values (%L,%L,''email'',''email'')', :'nid','17000000-0000-0000-0000-000000000002'),'23503','delivery owner mismatch');
set local role authenticated;
select set_config('request.jwt.claim.sub','17000000-0000-0000-0000-000000000002',true);
select pg_temp.ok((select count(*)=0 from public.notifications where id=:'nid'),'B cannot read A notification');
select pg_temp.ok(pg_temp.affected(format('update public.notifications set read_at=now() where id=%L', :'nid'))=0,'B cannot mark A notification');
select pg_temp.denied('select public.enqueue_notifications()','42501','user cannot invoke worker');
select pg_temp.denied('select public.claim_notification_deliveries()','42501','user cannot claim jobs');
reset role;
set local role anon;
select pg_temp.denied('select * from public.notifications','42501','anonymous cannot read notifications');
rollback;
