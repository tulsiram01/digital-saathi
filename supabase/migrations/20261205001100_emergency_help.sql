alter table public.emergency_contacts
 add column category text not null default 'other' check (category in ('police','ambulance','fire','women','child','disaster','hospital','other')),
 add column availability_hi text not null default '' check (char_length(availability_hi)<=200),
 add column availability_en text not null default '' check (char_length(availability_en)<=200);
-- Preserve legacy rows but require a fresh review before public display.
update public.emergency_contacts set is_published=false, verified_at=null;
alter table public.emergency_contacts add constraint emergency_public_details check (not is_published or (length(trim(availability_hi))>0 and length(trim(availability_en))>0 and phone ~ '^\+?[0-9][0-9 -]{1,19}$' and source_url ~ '^https://'));
grant insert (category,availability_hi,availability_en), update (category,availability_hi,availability_en) on public.emergency_contacts to authenticated;
