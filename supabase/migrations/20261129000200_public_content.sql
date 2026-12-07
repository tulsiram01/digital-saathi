-- Public content curated by staff. No rows are seeded: real data must come from a named source.
-- Anything shown as fact about services or contacts cannot be published without a source and verification.

-- Server decides who verified and when. Editing a verified record withdraws it until re-verified.
create function private.enforce_verification() returns trigger
language plpgsql set search_path = '' as $$
declare
  ignored text[] := array['is_published', 'verified_at', 'verified_by', 'updated_at', 'sort_order'];
begin
  if tg_op = 'UPDATE' and (to_jsonb(new) - ignored) is distinct from (to_jsonb(old) - ignored)
     and new.verified_at is not distinct from old.verified_at then
    new.verified_at := null;
    new.is_published := false;
  end if;
  if new.verified_at is null then
    new.verified_by := null;
  elsif tg_op = 'INSERT' or new.verified_at is distinct from old.verified_at then
    new.verified_at := now();
    new.verified_by := auth.uid();
  end if;
  -- Otherwise leave verified_by alone: clients cannot write it, and account deletion must be able to null it.
  return new;
end $$;

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_en text not null check (char_length(btrim(name_en)) between 2 and 160),
  name_hi text not null check (char_length(btrim(name_hi)) between 2 and 160),
  sort_order int not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger service_categories_set_updated_at before update on public.service_categories
  for each row execute function public.set_updated_at();
create trigger service_categories_audit after insert or update or delete on public.service_categories
  for each row execute function private.write_audit();
alter table public.service_categories enable row level security;
revoke all on public.service_categories from anon, authenticated;
grant select on public.service_categories to anon, authenticated;
grant insert (slug, name_en, name_hi, sort_order, is_published) on public.service_categories to authenticated;
grant update (slug, name_en, name_hi, sort_order, is_published) on public.service_categories to authenticated;
grant delete on public.service_categories to authenticated;
create policy "service_categories_read_published" on public.service_categories for select to anon, authenticated
  using (is_published);
create policy "service_categories_read_staff" on public.service_categories for select to authenticated
  using ((select private.is_staff()));
create policy "service_categories_insert" on public.service_categories for insert to authenticated
  with check ((select private.is_admin()));
create policy "service_categories_update" on public.service_categories for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "service_categories_delete_admin" on public.service_categories for delete to authenticated
  using ((select private.is_admin()));

create table public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.service_categories (id) on delete restrict,
  name_en text not null check (char_length(btrim(name_en)) between 2 and 160),
  name_hi text not null check (char_length(btrim(name_hi)) between 2 and 160),
  description_en text check (char_length(description_en) <= 4000),
  description_hi text check (char_length(description_hi) <= 4000),
  official_url text check (official_url ~ '^https://[^[:space:]]+$'),
  source_url text check (source_url ~ '^https://[^[:space:]]+$' and char_length(source_url) <= 500),
  is_published boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_published or (source_url is not null and verified_at is not null))
);
create index services_category_id_idx on public.services (category_id);
create index services_verified_by_idx on public.services (verified_by);
create trigger services_set_updated_at before update on public.services
  for each row execute function public.set_updated_at();
create trigger services_audit after insert or update or delete on public.services
  for each row execute function private.write_audit();
create trigger services_verification before insert or update on public.services
  for each row execute function private.enforce_verification();
alter table public.services enable row level security;
revoke all on public.services from anon, authenticated;
grant select on public.services to anon, authenticated;
grant insert (category_id, name_en, name_hi, description_en, description_hi, official_url, source_url, is_published, verified_at) on public.services to authenticated;
grant update (category_id, name_en, name_hi, description_en, description_hi, official_url, source_url, is_published, verified_at) on public.services to authenticated;
grant delete on public.services to authenticated;
create policy "services_read_published" on public.services for select to anon, authenticated
  using (is_published);
create policy "services_read_staff" on public.services for select to authenticated
  using ((select private.is_staff()));
create policy "services_insert" on public.services for insert to authenticated
  with check ((select private.is_staff()));
create policy "services_update" on public.services for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "services_delete_admin" on public.services for delete to authenticated
  using ((select private.is_admin()));

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title_en text not null check (char_length(btrim(title_en)) between 2 and 160),
  title_hi text not null check (char_length(btrim(title_hi)) between 2 and 160),
  body_en text not null check (char_length(btrim(body_en)) between 2 and 4000),
  body_hi text not null check (char_length(btrim(body_hi)) between 2 and 4000),
  source_url text check (source_url ~ '^https://[^[:space:]]+$' and char_length(source_url) <= 500),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index announcements_listing_0_idx on public.announcements (starts_at desc) where is_published;
create trigger announcements_set_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();
create trigger announcements_audit after insert or update or delete on public.announcements
  for each row execute function private.write_audit();
alter table public.announcements enable row level security;
revoke all on public.announcements from anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant insert (title_en, title_hi, body_en, body_hi, source_url, starts_at, ends_at, is_published) on public.announcements to authenticated;
grant update (title_en, title_hi, body_en, body_hi, source_url, starts_at, ends_at, is_published) on public.announcements to authenticated;
grant delete on public.announcements to authenticated;
create policy "announcements_read_published" on public.announcements for select to anon, authenticated
  using (is_published and starts_at <= now() and (ends_at is null or ends_at > now()));
create policy "announcements_read_staff" on public.announcements for select to authenticated
  using ((select private.is_staff()));
create policy "announcements_insert" on public.announcements for insert to authenticated
  with check ((select private.is_staff()));
create policy "announcements_update" on public.announcements for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "announcements_delete_admin" on public.announcements for delete to authenticated
  using ((select private.is_admin()));

create table public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  name_en text not null check (char_length(btrim(name_en)) between 2 and 160),
  name_hi text not null check (char_length(btrim(name_hi)) between 2 and 160),
  phone text not null check (phone ~ '^[0-9+][0-9 -]{1,19}$'),
  state text check (char_length(state) <= 60),
  district text check (char_length(district) <= 60),
  source_url text check (source_url ~ '^https://[^[:space:]]+$' and char_length(source_url) <= 500),
  sort_order int not null default 0,
  is_published boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_published or (source_url is not null and verified_at is not null))
);
create index emergency_contacts_verified_by_idx on public.emergency_contacts (verified_by);
create index emergency_contacts_listing_0_idx on public.emergency_contacts (state, district) where is_published;
create trigger emergency_contacts_set_updated_at before update on public.emergency_contacts
  for each row execute function public.set_updated_at();
create trigger emergency_contacts_audit after insert or update or delete on public.emergency_contacts
  for each row execute function private.write_audit();
create trigger emergency_contacts_verification before insert or update on public.emergency_contacts
  for each row execute function private.enforce_verification();
alter table public.emergency_contacts enable row level security;
revoke all on public.emergency_contacts from anon, authenticated;
grant select on public.emergency_contacts to anon, authenticated;
grant insert (name_en, name_hi, phone, state, district, source_url, sort_order, is_published, verified_at) on public.emergency_contacts to authenticated;
grant update (name_en, name_hi, phone, state, district, source_url, sort_order, is_published, verified_at) on public.emergency_contacts to authenticated;
grant delete on public.emergency_contacts to authenticated;
create policy "emergency_contacts_read_published" on public.emergency_contacts for select to anon, authenticated
  using (is_published);
create policy "emergency_contacts_read_staff" on public.emergency_contacts for select to authenticated
  using ((select private.is_staff()));
create policy "emergency_contacts_insert" on public.emergency_contacts for insert to authenticated
  with check ((select private.is_admin()));
create policy "emergency_contacts_update" on public.emergency_contacts for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "emergency_contacts_delete_admin" on public.emergency_contacts for delete to authenticated
  using ((select private.is_admin()));

create table public.local_services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.service_categories (id) on delete set null,
  name_en text not null check (char_length(btrim(name_en)) between 2 and 160),
  name_hi text not null check (char_length(btrim(name_hi)) between 2 and 160),
  address text check (char_length(address) <= 500),
  state text not null check (char_length(btrim(state)) between 2 and 60),
  district text not null check (char_length(btrim(district)) between 2 and 60),
  phone text check (phone ~ '^[0-9+][0-9 -]{1,19}$'),
  source_url text check (source_url ~ '^https://[^[:space:]]+$' and char_length(source_url) <= 500),
  is_published boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_published or (source_url is not null and verified_at is not null))
);
create index local_services_category_id_idx on public.local_services (category_id);
create index local_services_verified_by_idx on public.local_services (verified_by);
create index local_services_listing_0_idx on public.local_services (state, district) where is_published;
create trigger local_services_set_updated_at before update on public.local_services
  for each row execute function public.set_updated_at();
create trigger local_services_audit after insert or update or delete on public.local_services
  for each row execute function private.write_audit();
create trigger local_services_verification before insert or update on public.local_services
  for each row execute function private.enforce_verification();
alter table public.local_services enable row level security;
revoke all on public.local_services from anon, authenticated;
grant select on public.local_services to anon, authenticated;
grant insert (category_id, name_en, name_hi, address, state, district, phone, source_url, is_published, verified_at) on public.local_services to authenticated;
grant update (category_id, name_en, name_hi, address, state, district, phone, source_url, is_published, verified_at) on public.local_services to authenticated;
grant delete on public.local_services to authenticated;
create policy "local_services_read_published" on public.local_services for select to anon, authenticated
  using (is_published);
create policy "local_services_read_staff" on public.local_services for select to authenticated
  using ((select private.is_staff()));
create policy "local_services_insert" on public.local_services for insert to authenticated
  with check ((select private.is_staff()));
create policy "local_services_update" on public.local_services for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "local_services_delete_admin" on public.local_services for delete to authenticated
  using ((select private.is_admin()));

create table public.knowledge_articles (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.service_categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_en text not null check (char_length(btrim(title_en)) between 2 and 160),
  title_hi text not null check (char_length(btrim(title_hi)) between 2 and 160),
  body_en text not null check (char_length(btrim(body_en)) between 2 and 50000),
  body_hi text not null check (char_length(btrim(body_hi)) between 2 and 50000),
  source_url text check (source_url ~ '^https://[^[:space:]]+$' and char_length(source_url) <= 500),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index knowledge_articles_category_id_idx on public.knowledge_articles (category_id);
create trigger knowledge_articles_set_updated_at before update on public.knowledge_articles
  for each row execute function public.set_updated_at();
create trigger knowledge_articles_audit after insert or update or delete on public.knowledge_articles
  for each row execute function private.write_audit();
alter table public.knowledge_articles enable row level security;
revoke all on public.knowledge_articles from anon, authenticated;
grant select on public.knowledge_articles to anon, authenticated;
grant insert (category_id, slug, title_en, title_hi, body_en, body_hi, source_url, is_published) on public.knowledge_articles to authenticated;
grant update (category_id, slug, title_en, title_hi, body_en, body_hi, source_url, is_published) on public.knowledge_articles to authenticated;
grant delete on public.knowledge_articles to authenticated;
create policy "knowledge_articles_read_published" on public.knowledge_articles for select to anon, authenticated
  using (is_published);
create policy "knowledge_articles_read_staff" on public.knowledge_articles for select to authenticated
  using ((select private.is_staff()));
create policy "knowledge_articles_insert" on public.knowledge_articles for insert to authenticated
  with check ((select private.is_staff()));
create policy "knowledge_articles_update" on public.knowledge_articles for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "knowledge_articles_delete_admin" on public.knowledge_articles for delete to authenticated
  using ((select private.is_admin()));
