-- Module 05: government services directory.
-- Digital Saathi is NOT a government portal. This migration seeds structure (category names) only.
-- No service, eligibility rule, fee, deadline or link is seeded: every fact must come from an official source
-- and pass the review workflow below before it becomes public.

-- ---------- categories: one level of sub-categories ----------
alter table public.service_categories
  add column parent_id uuid references public.service_categories (id) on delete restrict,
  add constraint service_categories_not_own_parent check (parent_id is null or parent_id <> id);
create index service_categories_parent_id_idx on public.service_categories (parent_id);
grant insert (parent_id) on public.service_categories to authenticated;
grant update (parent_id) on public.service_categories to authenticated;

-- A sub-category cannot itself have children, so browsing stays two levels deep.
create function private.check_category_depth() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.parent_id is not null and exists (
       select 1 from public.service_categories p where p.id = new.parent_id and p.parent_id is not null)
  then
    raise exception 'category_too_deep' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.parent_id is not null
     and exists (select 1 from public.service_categories c where c.parent_id = new.id)
  then
    raise exception 'category_too_deep' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger service_categories_depth before insert or update of parent_id on public.service_categories
  for each row execute function private.check_category_depth();

insert into public.service_categories (slug, name_en, name_hi, sort_order, is_published, parent_id)
select v.slug, v.name_en, v.name_hi, v.sort_order, true, p.id
from public.service_categories p,
  (values
    ('gov-aadhaar', 'Aadhaar official services', 'आधार की आधिकारिक सेवाएँ', 1),
    ('gov-pan', 'PAN services', 'पैन सेवाएँ', 2),
    ('gov-voter', 'Voter services', 'मतदाता सेवाएँ', 3),
    ('gov-passport', 'Passport services', 'पासपोर्ट सेवाएँ', 4),
    ('gov-driving-licence', 'Driving licence', 'ड्राइविंग लाइसेंस', 5),
    ('gov-certificates', 'Government certificates', 'सरकारी प्रमाणपत्र', 6),
    ('gov-scholarships', 'Scholarships', 'छात्रवृत्तियाँ', 7),
    ('gov-jobs', 'Government jobs', 'सरकारी नौकरियाँ', 8),
    ('gov-welfare', 'Welfare schemes', 'कल्याणकारी योजनाएँ', 9),
    ('gov-pension', 'Pension services', 'पेंशन सेवाएँ', 10)
  ) as v (slug, name_en, name_hi, sort_order)
where p.slug = 'government'
on conflict (slug) do nothing;

-- Sub-categories are browsed inside the directory, not in the site-wide category list or search.
create or replace function public.search_content(term text, max_results int default 10)
returns table (kind text, id uuid, slug text, title_en text, title_hi text)
language sql stable security invoker set search_path = '' as $$
  with q as (select lower(left(btrim(coalesce(term, '')), 80)) as t),
  found as (
    select 'category' as kind, c.id, c.slug, c.name_en as title_en, c.name_hi as title_hi,
           concat_ws(' ', c.name_en, c.name_hi) as body
    from public.service_categories c where c.is_published and c.parent_id is null
    union all
    select 'service', s.id, null, s.name_en, s.name_hi,
           concat_ws(' ', s.name_en, s.name_hi, s.description_en, s.description_hi)
    from public.services s where s.is_published
    union all
    select 'article', a.id, a.slug, a.title_en, a.title_hi,
           concat_ws(' ', a.title_en, a.title_hi, a.body_en, a.body_hi)
    from public.knowledge_articles a where a.is_published
  )
  select f.kind, f.id, f.slug, f.title_en, f.title_hi
  from found f, q
  where char_length(q.t) >= 2 and strpos(lower(f.body), q.t) > 0
  order by (strpos(lower(f.title_en), q.t) > 0 or strpos(lower(f.title_hi), q.t) > 0) desc, f.title_en, f.id
  limit least(greatest(coalesce(max_results, 10), 1), 30)
$$;

-- ---------- validators ----------
-- Official sources only: https and a government-controlled domain (gov.in or nic.in). Userinfo tricks such as
-- https://uidai.gov.in@evil.test and look-alikes such as gov.in.evil.test do not match.
-- A genuine official site on another domain needs a deliberate change to this function.
create function private.is_official_url(url text) returns boolean language sql immutable set search_path = '' as $$
  select url is not null and char_length(url) <= 500
     and url ~* '^https://([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+(gov\.in|nic\.in)(:[0-9]{1,5})?([/?#][^[:space:]]*)?$'
$$;

-- Document checklist: a JSON array (max 30) of {"en": "...", "hi": "..."} items.
create function private.valid_documents(d jsonb) returns boolean language sql immutable set search_path = '' as $$
  select d is not null and jsonb_typeof(d) = 'array' and jsonb_array_length(d) <= 30
     and not exists (
       select 1 from jsonb_array_elements(d) e
       where not coalesce(
         jsonb_typeof(e) = 'object'
         and jsonb_typeof(e -> 'en') = 'string' and jsonb_typeof(e -> 'hi') = 'string'
         and char_length(btrim(e ->> 'en')) between 2 and 200
         and char_length(btrim(e ->> 'hi')) between 2 and 200, false))
$$;

-- ---------- services: content and workflow columns ----------
-- The old verification trigger is replaced by the workflow guard below.
drop trigger services_verification on public.services;

alter table public.services
  add column status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'published', 'archived')),
  add column source_name text check (char_length(btrim(source_name)) between 2 and 160),
  add column eligibility_en text check (char_length(eligibility_en) <= 4000),
  add column eligibility_hi text check (char_length(eligibility_hi) <= 4000),
  add column application_en text check (char_length(application_en) <= 4000),
  add column application_hi text check (char_length(application_hi) <= 4000),
  add column required_documents jsonb not null default '[]'::jsonb check (private.valid_documents(required_documents)),
  add column approved_at timestamptz,
  add column published_at timestamptz,
  add column archived_at timestamptz;

-- Rows published before this module have no source name, approval or official-domain check.
-- They are withdrawn and must be reviewed again.
update public.services set is_published = false, verified_at = null, verified_by = null where is_published;

-- NOT VALID: old rows are not rewritten, but every new or edited row must pass.
alter table public.services
  add constraint services_official_url_chk check (official_url is null or private.is_official_url(official_url)) not valid,
  add constraint services_source_official_chk check (source_url is null or private.is_official_url(source_url)) not valid,
  add constraint services_approved_chk check (
    status not in ('approved', 'published')
    or (official_url is not null and source_url is not null and source_name is not null
        and verified_at is not null and approved_at is not null)),
  add constraint services_published_at_chk check (status <> 'published' or published_at is not null),
  add constraint services_flag_chk check (is_published = (status = 'published'));
create index services_listing_idx on public.services (name_en) where is_published;
create index services_status_idx on public.services (status, updated_at desc);

-- Clients write content only. Status, verification and publication move through service_transition().
revoke insert (is_published, verified_at), update (is_published, verified_at) on public.services from authenticated;
grant insert (source_name, eligibility_en, eligibility_hi, application_en, application_hi, required_documents) on public.services to authenticated;
grant update (source_name, eligibility_en, eligibility_hi, application_en, application_hi, required_documents) on public.services to authenticated;

create function private.service_guard() returns trigger language plpgsql set search_path = '' as $$
declare
  workflow text[] := array['status', 'is_published', 'verified_at', 'verified_by', 'approved_at', 'published_at', 'archived_at', 'updated_at'];
begin
  if tg_op = 'UPDATE' and (to_jsonb(new) - workflow) is distinct from (to_jsonb(old) - workflow) then
    if old.status = 'archived' then
      raise exception 'archived_read_only' using errcode = '55000';
    end if;
    if old.status <> 'draft' then
      -- Edited content has not been reviewed: it goes back to draft and leaves the public site.
      new.status := 'draft';
      new.verified_at := null;
      new.verified_by := null;
      new.approved_at := null;
      new.published_at := null;
    end if;
  end if;
  new.is_published := (new.status = 'published');
  return new;
end $$;
create trigger services_guard before insert or update on public.services
  for each row execute function private.service_guard();

-- Moderators work on drafts and items in review. Only admins touch approved, published or archived records.
drop policy "services_update" on public.services;
create policy "services_update" on public.services for update to authenticated
  using ((select private.is_admin()) or ((select private.is_staff()) and status in ('draft', 'in_review')))
  with check ((select private.is_staff()));
drop policy "services_delete_admin" on public.services;
create policy "services_delete_admin" on public.services for delete to authenticated
  using ((select private.is_admin()) and status in ('draft', 'archived'));

-- ---------- review history ----------
create table public.service_reviews (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  from_status text not null,
  to_status text not null,
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index service_reviews_service_idx on public.service_reviews (service_id, created_at desc);
create index service_reviews_actor_idx on public.service_reviews (actor_id);
alter table public.service_reviews enable row level security;
revoke all on public.service_reviews from anon, authenticated;
grant select on public.service_reviews to authenticated;
create policy "service_reviews_read_staff" on public.service_reviews for select to authenticated
  using ((select private.is_staff()));

-- ---------- workflow ----------
-- draft -> in_review -> approved -> published -> archived, with send-back and restore paths.
-- Moderators submit and withdraw. Admins approve, publish, unpublish, archive and restore.
create function public.service_transition(p_id uuid, p_to text, p_note text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  s public.services;
  actor uuid := auth.uid();
  is_admin boolean;
  needs text;
begin
  if actor is null or not (select private.is_staff()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  is_admin := (select private.is_admin());
  if p_to is null or p_to not in ('draft', 'in_review', 'approved', 'published', 'archived') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  if char_length(coalesce(p_note, '')) > 1000 then
    raise exception 'note_too_long' using errcode = '22023';
  end if;
  select * into s from public.services where id = p_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;

  needs := case
    when s.status = 'draft' and p_to = 'in_review' then 'staff'
    when s.status = 'in_review' and p_to = 'draft' then 'staff'
    when s.status = 'in_review' and p_to = 'approved' then 'admin'
    when s.status = 'approved' and p_to in ('published', 'draft') then 'admin'
    when s.status = 'published' and p_to in ('archived', 'draft') then 'admin'
    when s.status in ('draft', 'in_review') and p_to = 'archived' then 'admin'
    when s.status = 'archived' and p_to = 'draft' then 'admin'
  end;
  if needs is null then raise exception 'transition_not_allowed' using errcode = '55000'; end if;
  if needs = 'admin' and not is_admin then raise exception 'forbidden' using errcode = '42501'; end if;

  if p_to in ('in_review', 'approved') and (s.official_url is null or s.source_url is null or s.source_name is null) then
    raise exception 'incomplete' using errcode = '23514';
  end if;

  update public.services set
    status = p_to,
    verified_at = case p_to when 'approved' then now() when 'draft' then null else verified_at end,
    verified_by = case p_to when 'approved' then actor when 'draft' then null else verified_by end,
    approved_at = case p_to when 'approved' then now() when 'draft' then null else approved_at end,
    published_at = case p_to when 'published' then now() when 'draft' then null else published_at end,
    archived_at = case p_to when 'archived' then now() else null end
  where id = p_id;

  insert into public.service_reviews (service_id, actor_id, from_status, to_status, note)
    values (p_id, actor, s.status, p_to, nullif(btrim(p_note), ''));
  return p_to;
end $$;
revoke all on function public.service_transition(uuid, text, text) from public;
grant execute on function public.service_transition(uuid, text, text) to authenticated;

-- ---------- directory search ----------
-- SECURITY INVOKER keeps RLS in force; is_published is also filtered explicitly so staff never see drafts here.
-- Matching is a literal substring match (no LIKE patterns), so user input cannot inject wildcards.
create function public.search_services(
  term text default null, category_slug text default null, max_results int default 50, result_offset int default 0)
returns setof public.services language sql stable security invoker set search_path = '' as $$
  with q as (select lower(left(btrim(coalesce(term, '')), 80)) as t),
  cat as (
    select c.id from public.service_categories c
    where category_slug is not null and c.is_published
      and (c.slug = category_slug
           or c.parent_id = (select p.id from public.service_categories p where p.slug = category_slug and p.is_published))
  )
  select s.* from public.services s, q
  where s.is_published and s.status = 'published'
    and (category_slug is null or s.category_id in (select id from cat))
    and (q.t = '' or strpos(lower(concat_ws(' ', s.name_en, s.name_hi, s.description_en, s.description_hi,
          s.eligibility_en, s.eligibility_hi, s.source_name)), q.t) > 0)
  order by (q.t <> '' and (strpos(lower(s.name_en), q.t) > 0 or strpos(lower(s.name_hi), q.t) > 0)) desc, s.name_en, s.id
  limit least(greatest(coalesce(max_results, 50), 1), 100)
  offset greatest(coalesce(result_offset, 0), 0)
$$;
revoke all on function public.search_services(text, text, int, int) from public;
grant execute on function public.search_services(text, text, int, int) to anon, authenticated;
