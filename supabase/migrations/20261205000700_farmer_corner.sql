create table public.farmer_articles (
 id uuid primary key default gen_random_uuid(),
 category text not null check (category in ('crop','guide','seed','scheme','calendar')),
 crop_category text not null default '', state text not null default '', district text not null default '',
 title_hi text not null check (length(trim(title_hi)) > 0), title_en text not null check (length(trim(title_en)) > 0),
 body_hi text not null check (length(trim(body_hi)) > 0), body_en text not null check (length(trim(body_en)) > 0),
 source_name text not null check (length(trim(source_name)) > 0), source_url text not null check (source_url ~ '^https://[^[:space:]]+$'),
 published_at timestamptz, verified_at timestamptz,
 check (district = '' or state <> ''), check ((published_at is null) = (verified_at is null))
);
alter table public.farmer_articles enable row level security;
revoke all on public.farmer_articles from anon, authenticated;
grant select on public.farmer_articles to anon, authenticated;
grant insert, update, delete on public.farmer_articles to authenticated;
create policy farmer_public on public.farmer_articles for select using (published_at is not null and verified_at is not null);
create policy farmer_admin on public.farmer_articles for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create function private.farmer_review() returns trigger language plpgsql set search_path = '' as $$
begin
 if tg_op = 'INSERT' then new.published_at := null; new.verified_at := null;
 elsif (to_jsonb(new) - 'published_at' - 'verified_at') is distinct from (to_jsonb(old) - 'published_at' - 'verified_at') then
 new.published_at := null; new.verified_at := null;
 elsif new.published_at is not null and new.verified_at is not null then
 new.published_at := coalesce(old.published_at, now()); new.verified_at := now();
 end if;
 return new;
end $$;
create trigger farmer_review before insert or update on public.farmer_articles for each row execute function private.farmer_review();
create trigger farmer_audit after insert or update or delete on public.farmer_articles for each row execute function private.write_audit();
