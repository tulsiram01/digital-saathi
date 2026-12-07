-- Preserve existing records, require fresh admin review.
alter table public.local_services add column city text not null default '' check (char_length(city)<=100), add column service_type text not null default 'other' check (service_type in ('hospital','bank','csc','computer','printing','electrician','plumber','repair','other')), add column description_hi text not null default '' check (char_length(description_hi)<=2000), add column description_en text not null default '' check (char_length(description_en)<=2000);
update public.local_services set is_published=false, verified_at=null;
alter table public.local_services add constraint local_public_complete check (not is_published or (verified_at is not null and source_url is not null and service_type <> 'other' and length(btrim(city))>0 and address is not null and length(btrim(address))>0));
drop policy local_services_insert on public.local_services;
drop policy local_services_update on public.local_services;
create policy local_services_insert on public.local_services for insert to authenticated with check ((select private.is_admin()));
create policy local_services_update on public.local_services for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
grant insert (city,service_type,description_hi,description_en), update (city,service_type,description_hi,description_en) on public.local_services to authenticated;
create function private.local_review_reset() returns trigger language plpgsql set search_path='' as $$ begin
if tg_op='INSERT' then new.is_published=false; new.verified_at=null;
elsif (to_jsonb(new)-array['is_published','verified_at','verified_by','updated_at']) is distinct from (to_jsonb(old)-array['is_published','verified_at','verified_by','updated_at']) then new.is_published=false; new.verified_at=null; new.verified_by=null;
end if; return new; end $$;
create trigger local_services_review_reset before insert or update on public.local_services for each row execute function private.local_review_reset();
