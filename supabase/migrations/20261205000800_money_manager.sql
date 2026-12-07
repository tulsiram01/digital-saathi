-- Preserve existing expenses and owner-only RLS.
alter table public.expenses add column kind text not null default 'expense' check (kind in ('income','expense'));
grant insert (kind), update (kind) on public.expenses to authenticated;
