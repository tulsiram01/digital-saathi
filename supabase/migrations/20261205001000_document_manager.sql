-- Preserve legacy file references; new checklist entries are metadata only.
alter table public.documents alter column storage_path drop not null, alter column mime_type drop not null, alter column size_bytes drop not null;
alter table public.documents add column category text not null default 'other' check (category in ('aadhaar','pan','voter','licence','insurance','passport','education','other')), add column reminder_enabled boolean not null default false, add constraint document_reminder_date check (not reminder_enabled or expires_on is not null);
revoke insert (storage_path,mime_type,size_bytes), update (storage_path,mime_type,size_bytes) on public.documents from authenticated;
grant insert (category,reminder_enabled), update (category,reminder_enabled) on public.documents to authenticated;
create index documents_expiry_idx on public.documents(user_id, expires_on);
-- A linked reminder is maintained atomically, under the caller's RLS permissions.
alter table public.documents add constraint documents_id_owner_unique unique(id,user_id);
alter table public.reminders add column document_id uuid;
alter table public.reminders add constraint reminders_document_owner_fk foreign key(document_id,user_id) references public.documents(id,user_id) on delete cascade;
create unique index reminders_document_unique on public.reminders(document_id,user_id);
grant insert(document_id) on public.reminders to authenticated;
create function public.sync_document_reminder() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.reminder_enabled then
    insert into public.reminders(document_id,title,remind_at) values(new.id,left('Document expiry: ' || new.title,200), ((new.expires_on - 30)::timestamp at time zone 'Asia/Kolkata'))
    on conflict(document_id,user_id) do update set title=excluded.title,remind_at=excluded.remind_at,is_done=false;
  else
    delete from public.reminders where document_id=new.id and user_id=new.user_id;
  end if;
  return new;
end $$;
create trigger sync_document_reminder after insert or update of title,expires_on,reminder_enabled on public.documents for each row execute function public.sync_document_reminder();
