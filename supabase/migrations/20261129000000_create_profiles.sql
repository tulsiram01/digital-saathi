create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(btrim(full_name)) between 2 and 80),
  phone text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  preferred_language text not null default 'hi' check (preferred_language in ('hi', 'en')),
  state text check (state is null or char_length(state) <= 60),
  district text check (district is null or char_length(district) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Supabase grants broad table privileges by default; narrow them explicitly.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, full_name, phone, preferred_language, state, district)
  on public.profiles to authenticated;
grant update (full_name, phone, preferred_language, state, district)
  on public.profiles to authenticated;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Sign-up metadata is user controlled: invalid values are dropped, never trusted.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  v_lang text := new.raw_user_meta_data ->> 'preferred_language';
begin
  insert into public.profiles (id, full_name, preferred_language)
  values (
    new.id,
    case when char_length(v_name) between 2 and 80 then v_name end,
    case when v_lang in ('hi', 'en') then v_lang else 'hi' end
  );
  return new;
end $$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
