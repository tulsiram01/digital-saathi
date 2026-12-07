create table public.notification_preferences (
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 timezone text not null default 'Asia/Kolkata', email_enabled boolean not null default false, push_enabled boolean not null default false,
 tasks boolean not null default true, study boolean not null default true, documents boolean not null default true, budgets boolean not null default true, announcements boolean not null default true
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
 event_key text not null, kind text not null, title_hi text not null, title_en text not null, created_at timestamptz not null default now(), read_at timestamptz,
 unique(user_id,event_key)
);
create table public.notification_subscriptions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade,
 subscription jsonb not null, unique(user_id,subscription)
);
create table public.notification_deliveries (
 id uuid primary key default gen_random_uuid(), notification_id uuid not null references public.notifications on delete cascade,
 user_id uuid not null references auth.users on delete cascade, channel text not null check(channel in ('email','push')),
 target text not null, status text not null default 'pending', attempts int not null default 0, next_attempt timestamptz not null default now(), last_error text,
 unique(notification_id,channel,target)
);
create index notification_queue_idx on public.notification_deliveries(next_attempt) where status in ('pending','sending');
 do $$ declare t text; begin foreach t in array array['notification_preferences','notifications','notification_subscriptions','notification_deliveries'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 execute format('create policy owner_read on public.%I for select to authenticated using (user_id = auth.uid())',t);
 end loop; end $$;
grant select on public.notification_preferences,public.notifications,public.notification_subscriptions to authenticated;
grant select(id,notification_id,user_id,channel,status,attempts,next_attempt,last_error) on public.notification_deliveries to authenticated;
grant insert(timezone,email_enabled,push_enabled,tasks,study,documents,budgets,announcements),update(timezone,email_enabled,push_enabled,tasks,study,documents,budgets,announcements) on public.notification_preferences to authenticated;
-- Upsert uses the default owner; no client can assign another owner.
create policy own_insert on public.notification_preferences for insert to authenticated with check(user_id=auth.uid());
create policy own_update on public.notification_preferences for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant update(read_at) on public.notifications to authenticated;
create policy own_update on public.notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant insert(subscription),delete on public.notification_subscriptions to authenticated;
create policy own_insert on public.notification_subscriptions for insert to authenticated with check(user_id=auth.uid());
create policy own_delete on public.notification_subscriptions for delete to authenticated using(user_id=auth.uid());
create function private.validate_notification_timezone() returns trigger language plpgsql set search_path='' as $$ begin if not exists(select 1 from pg_catalog.pg_timezone_names where name=new.timezone) then raise exception 'Invalid timezone'; end if; return new; end $$;
create trigger notification_timezone before insert or update on public.notification_preferences for each row execute function private.validate_notification_timezone();
create function public.enqueue_notifications() returns void language plpgsql security definer set search_path='' as $$ begin
 insert into public.notifications(user_id,event_key,kind,title_hi,title_en)
 select p.user_id,e.key,e.kind,e.hi,e.en from public.notification_preferences p cross join lateral (
 select 'task:'||t.id||':'||t.due_on as key,'tasks' as kind,'कार्य की तारीख आज है' as hi,'Task due today' as en from public.tasks t where t.user_id=p.user_id and p.tasks and t.status<>'done' and t.due_on=(now() at time zone p.timezone)::date
 union all select 'reminder:'||r.id||':'||r.remind_at::text||':'||case when r.repeat='none' then '' when r.repeat='daily' then ((now() at time zone p.timezone)::date)::text when r.repeat='weekly' then date_trunc('week',now() at time zone p.timezone)::text else date_trunc('month',now() at time zone p.timezone)::text end,case when r.document_id is not null then 'documents' else 'tasks' end,'आपका रिमाइंडर देय है','Your reminder is due' from public.reminders r where r.user_id=p.user_id and not r.is_done and r.remind_at<=now() and (case when r.document_id is not null then p.documents else p.tasks end) and (r.repeat='none' or (now() at time zone p.timezone)::time >= (r.remind_at at time zone p.timezone)::time and (r.repeat='daily' or r.repeat='weekly' and extract(isodow from now() at time zone p.timezone)=extract(isodow from r.remind_at at time zone p.timezone) or r.repeat='monthly' and extract(day from now() at time zone p.timezone)=least(extract(day from r.remind_at at time zone p.timezone),extract(day from date_trunc('month',now() at time zone p.timezone)+interval '1 month - 1 day'))))
 union all select 'exam:'||x.id||':'||x.exam_on,'study','परीक्षा नजदीक है','Upcoming exam' from public.exams x where x.user_id=p.user_id and p.study and (now() at time zone p.timezone)::date between x.exam_on-x.remind_days and x.exam_on
 union all select 'budget:'||b.id||':'||b.month||':'||v.threshold,'budgets','बजट सीमा की सूचना','Budget threshold reached' from public.budgets b cross join (values(80),(100)) v(threshold) where b.user_id=p.user_id and p.budgets and b.month=date_trunc('month',now() at time zone p.timezone)::date and (select coalesce(sum(a.amount),0) from public.expenses a where a.user_id=p.user_id and a.kind='expense' and a.spent_on>=b.month and a.spent_on<b.month+interval '1 month' and (b.category='all' or a.category=b.category))*100>=b.amount*v.threshold
 union all select 'announcement:'||a.id||':'||a.updated_at::text,'announcements',a.title_hi,a.title_en from public.announcements a where p.announcements and a.is_published and a.starts_at<=now() and (a.ends_at is null or a.ends_at>now())
 ) e on conflict do nothing;
 insert into public.notification_deliveries(notification_id,user_id,channel,target)
 select n.id,n.user_id,'email','email' from public.notifications n join public.notification_preferences p using(user_id) where p.email_enabled and n.created_at>now()-interval '5 minutes' on conflict do nothing;
 insert into public.notification_deliveries(notification_id,user_id,channel,target)
 select n.id,n.user_id,'push',s.id::text from public.notifications n join public.notification_preferences p using(user_id) join public.notification_subscriptions s using(user_id) where p.push_enabled and n.created_at>now()-interval '5 minutes' on conflict do nothing;
 end $$;
create function public.claim_notification_deliveries() returns setof public.notification_deliveries language sql security definer set search_path='' as $$
 update public.notification_deliveries d set status='sending',attempts=attempts+1,next_attempt=now()+interval '10 minutes' where id in (select id from public.notification_deliveries where status in ('pending','sending') and next_attempt<=now() and attempts<5 order by next_attempt limit 5 for update skip locked) returning d.*;
$$;
revoke all on function public.enqueue_notifications(),public.claim_notification_deliveries() from public,anon,authenticated;
grant execute on function public.enqueue_notifications(),public.claim_notification_deliveries() to service_role;
