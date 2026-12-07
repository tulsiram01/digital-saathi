-- Roles, authorization helpers and the audit trail.
create type public.app_role as enum ('admin', 'moderator');

-- Not exposed through the API: only used inside policies and functions.
create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);
create index user_roles_granted_by_idx on public.user_roles (granted_by);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  table_name text not null,
  record_id text not null,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_actor_idx on public.audit_logs (actor_id);
create index audit_logs_record_idx on public.audit_logs (table_name, record_id);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

-- SECURITY DEFINER so policies can read user_roles without recursing into its own RLS.
create function private.has_role(wanted public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = wanted)
$$;
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('admin')
$$;
create function private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('admin') or private.has_role('moderator')
$$;
revoke all on function private.has_role(public.app_role), private.is_admin(), private.is_staff() from public;
grant execute on function private.is_admin(), private.is_staff() to authenticated;

create function private.write_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  -- Free text written by users ('message') is not copied, so deleting it really deletes it.
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) - 'message' end;
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) - 'message' end;
begin
  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    -- The actor may be the user being deleted (cascade), who can no longer be referenced.
    (select id from auth.users where id = auth.uid()),
    tg_op, tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'user_id', v_old ->> 'user_id'),
    v_old, v_new
  );
  return null;
end $$;
revoke all on function private.write_audit() from public;

create trigger user_roles_audit after insert or update or delete on public.user_roles
  for each row execute function private.write_audit();

alter table public.user_roles enable row level security;
alter table public.audit_logs enable row level security;
revoke all on public.user_roles, public.audit_logs from anon, authenticated;
-- No write grants: roles change only through set_user_role().
grant select on public.user_roles, public.audit_logs to authenticated;

create policy "user_roles_select_own_or_admin" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "audit_logs_select_admin" on public.audit_logs for select to authenticated
  using ((select private.is_admin()));

create function public.set_user_role(target uuid, wanted public.app_role, enabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Serialise role changes so two admins cannot remove each other at the same moment.
  lock table public.user_roles in share row exclusive mode;
  if not private.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if target is null or wanted is null or enabled is null then
    raise exception 'invalid_arguments' using errcode = '22023';
  end if;
  if enabled then
    insert into public.user_roles (user_id, role, granted_by) values (target, wanted, auth.uid())
    on conflict do nothing;
  else
    if wanted = 'admin'
       and exists (select 1 from public.user_roles where user_id = target and role = 'admin')
       and (select count(*) from public.user_roles where role = 'admin') = 1 then
      raise exception 'last_admin' using errcode = 'P0001';
    end if;
    delete from public.user_roles where user_id = target and role = wanted;
  end if;
end $$;

create function public.admin_list_users(search text default '', page_size int default 20, page_offset int default 0)
returns table (id uuid, email text, full_name text, email_confirmed boolean, roles public.app_role[], total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, p.full_name, u.email_confirmed_at is not null,
           array(select r.role from public.user_roles r where r.user_id = u.id order by r.role),
           count(*) over ()
    from auth.users u
    left join public.profiles p on p.id = u.id
    where coalesce(search, '') = ''
       or strpos(lower(u.email), lower(search)) > 0
       or strpos(lower(coalesce(p.full_name, '')), lower(search)) > 0
    order by u.created_at desc, u.id
    limit least(greatest(coalesce(page_size, 20), 1), 100)
    offset greatest(coalesce(page_offset, 0), 0);
end $$;

revoke all on function public.set_user_role(uuid, public.app_role, boolean) from public, anon;
revoke all on function public.admin_list_users(text, int, int) from public, anon;
grant execute on function public.set_user_role(uuid, public.app_role, boolean) to authenticated;
grant execute on function public.admin_list_users(text, int, int) to authenticated;
