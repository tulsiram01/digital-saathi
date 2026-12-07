-- Enforce notification ownership even for trusted worker mistakes.
alter table public.notifications add constraint notifications_id_owner_unique unique(id,user_id);
alter table public.notification_deliveries add constraint notification_delivery_owner_fk foreign key(notification_id,user_id) references public.notifications(id,user_id) on delete cascade;
create index notification_delivery_owner_idx on public.notification_deliveries(user_id,notification_id);
create index if not exists notification_delivery_notification_owner_idx on public.notification_deliveries(notification_id,user_id);
create index if not exists notification_history_owner_date_idx on public.notifications(user_id,created_at desc);
-- Serialize feedback submissions per user, limiting abuse via direct API calls.
create function private.limit_feedback_insert() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 17));
 if (select count(*) from public.feedback where user_id=new.user_id and created_at > now()-interval '1 hour') >= 10 then
  raise exception 'feedback_rate_limit' using errcode='P0001';
 end if;
 return new;
end $$;
revoke all on function private.limit_feedback_insert() from public,anon,authenticated;
create trigger feedback_rate_limit before insert on public.feedback for each row execute function private.limit_feedback_insert();
