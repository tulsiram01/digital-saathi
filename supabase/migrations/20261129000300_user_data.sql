-- Data private to its owner. Staff have no access (feedback is the one exception).

create table public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 160),
  description text check (char_length(description) <= 2000),
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create index study_plans_0_idx on public.study_plans (user_id, starts_on);
create trigger study_plans_set_updated_at before update on public.study_plans
  for each row execute function public.set_updated_at();
alter table public.study_plans enable row level security;
revoke all on public.study_plans from anon, authenticated;
grant select, delete on public.study_plans to authenticated;
grant insert (title, description, starts_on, ends_on) on public.study_plans to authenticated;
grant update (title, description, starts_on, ends_on) on public.study_plans to authenticated;
create policy "study_plans_select_own" on public.study_plans for select to authenticated using (user_id = (select auth.uid()));
create policy "study_plans_insert_own" on public.study_plans for insert to authenticated with check (user_id = (select auth.uid()));
create policy "study_plans_delete_own" on public.study_plans for delete to authenticated using (user_id = (select auth.uid()));
create policy "study_plans_update_own" on public.study_plans for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  study_plan_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  notes text check (char_length(notes) <= 2000),
  due_on date,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (study_plan_id, user_id) references public.study_plans (id, user_id) on delete set null (study_plan_id)
);
create index tasks_0_idx on public.tasks (user_id, status, due_on);
create index tasks_1_idx on public.tasks (study_plan_id, user_id);
create trigger tasks_set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();
alter table public.tasks enable row level security;
revoke all on public.tasks from anon, authenticated;
grant select, delete on public.tasks to authenticated;
grant insert (study_plan_id, title, notes, due_on, priority, status) on public.tasks to authenticated;
grant update (study_plan_id, title, notes, due_on, priority, status) on public.tasks to authenticated;
create policy "tasks_select_own" on public.tasks for select to authenticated using (user_id = (select auth.uid()));
create policy "tasks_insert_own" on public.tasks for insert to authenticated with check (user_id = (select auth.uid()));
create policy "tasks_delete_own" on public.tasks for delete to authenticated using (user_id = (select auth.uid()));
create policy "tasks_update_own" on public.tasks for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  remind_at timestamptz not null,
  repeat text not null default 'none' check (repeat in ('none', 'daily', 'weekly', 'monthly')),
  is_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete set null (task_id)
);
create index reminders_0_idx on public.reminders (user_id, remind_at);
create index reminders_1_idx on public.reminders (task_id, user_id);
create trigger reminders_set_updated_at before update on public.reminders
  for each row execute function public.set_updated_at();
alter table public.reminders enable row level security;
revoke all on public.reminders from anon, authenticated;
grant select, delete on public.reminders to authenticated;
grant insert (task_id, title, remind_at, repeat, is_done) on public.reminders to authenticated;
grant update (task_id, title, remind_at, repeat, is_done) on public.reminders to authenticated;
create policy "reminders_select_own" on public.reminders for select to authenticated using (user_id = (select auth.uid()));
create policy "reminders_insert_own" on public.reminders for insert to authenticated with check (user_id = (select auth.uid()));
create policy "reminders_delete_own" on public.reminders for delete to authenticated using (user_id = (select auth.uid()));
create policy "reminders_update_own" on public.reminders for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  category text not null check (char_length(btrim(category)) between 1 and 40),
  note text check (char_length(note) <= 500),
  spent_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index expenses_0_idx on public.expenses (user_id, spent_on desc);
create trigger expenses_set_updated_at before update on public.expenses
  for each row execute function public.set_updated_at();
alter table public.expenses enable row level security;
revoke all on public.expenses from anon, authenticated;
grant select, delete on public.expenses to authenticated;
grant insert (amount, category, note, spent_on) on public.expenses to authenticated;
grant update (amount, category, note, spent_on) on public.expenses to authenticated;
create policy "expenses_select_own" on public.expenses for select to authenticated using (user_id = (select auth.uid()));
create policy "expenses_insert_own" on public.expenses for insert to authenticated with check (user_id = (select auth.uid()));
create policy "expenses_delete_own" on public.expenses for delete to authenticated using (user_id = (select auth.uid()));
create policy "expenses_update_own" on public.expenses for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  category text not null check (char_length(btrim(category)) between 1 and 40),
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, month, category)
);
create trigger budgets_set_updated_at before update on public.budgets
  for each row execute function public.set_updated_at();
alter table public.budgets enable row level security;
revoke all on public.budgets from anon, authenticated;
grant select, delete on public.budgets to authenticated;
grant insert (month, category, amount) on public.budgets to authenticated;
grant update (month, category, amount) on public.budgets to authenticated;
create policy "budgets_select_own" on public.budgets for select to authenticated using (user_id = (select auth.uid()));
create policy "budgets_insert_own" on public.budgets for insert to authenticated with check (user_id = (select auth.uid()));
create policy "budgets_delete_own" on public.budgets for delete to authenticated using (user_id = (select auth.uid()));
create policy "budgets_update_own" on public.budgets for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes bigint not null check (size_bytes between 1 and 10485760),
  expires_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_with(storage_path, user_id::text || '/') and storage_path !~ '\.\.')
);
create index documents_0_idx on public.documents (user_id, created_at desc);
create trigger documents_set_updated_at before update on public.documents
  for each row execute function public.set_updated_at();
alter table public.documents enable row level security;
revoke all on public.documents from anon, authenticated;
grant select, delete on public.documents to authenticated;
grant insert (title, storage_path, mime_type, size_bytes, expires_on) on public.documents to authenticated;
grant update (title, storage_path, mime_type, size_bytes, expires_on) on public.documents to authenticated;
create policy "documents_select_own" on public.documents for select to authenticated using (user_id = (select auth.uid()));
create policy "documents_insert_own" on public.documents for insert to authenticated with check (user_id = (select auth.uid()));
create policy "documents_delete_own" on public.documents for delete to authenticated using (user_id = (select auth.uid()));
create policy "documents_update_own" on public.documents for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  service_id uuid references public.services (id) on delete cascade,
  article_id uuid references public.knowledge_articles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, service_id),
  unique (user_id, article_id),
  check (num_nonnulls(service_id, article_id) = 1)
);
create index bookmarks_0_idx on public.bookmarks (service_id);
create index bookmarks_1_idx on public.bookmarks (article_id);
create trigger bookmarks_set_updated_at before update on public.bookmarks
  for each row execute function public.set_updated_at();
alter table public.bookmarks enable row level security;
revoke all on public.bookmarks from anon, authenticated;
grant select, delete on public.bookmarks to authenticated;
grant insert (service_id, article_id) on public.bookmarks to authenticated;
create policy "bookmarks_select_own" on public.bookmarks for select to authenticated using (user_id = (select auth.uid()));
create policy "bookmarks_insert_own" on public.bookmarks for insert to authenticated with check (user_id = (select auth.uid())
    and (service_id is null or exists (select 1 from public.services s where s.id = service_id and s.is_published))
    and (article_id is null or exists (select 1 from public.knowledge_articles a where a.id = article_id and a.is_published)));
create policy "bookmarks_delete_own" on public.bookmarks for delete to authenticated using (user_id = (select auth.uid()));

-- Users send and read their own feedback; staff read all and answer it.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category text not null check (category in ('bug', 'suggestion', 'content', 'other')),
  message text not null check (char_length(btrim(message)) between 5 and 2000),
  rating smallint check (rating between 1 and 5),
  status text not null default 'new' check (status in ('new', 'in_review', 'closed')),
  staff_reply text check (char_length(staff_reply) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index feedback_user_idx on public.feedback (user_id, created_at desc);
create index feedback_status_idx on public.feedback (status, created_at desc);
create trigger feedback_set_updated_at before update on public.feedback
  for each row execute function public.set_updated_at();
create trigger feedback_audit after update on public.feedback
  for each row execute function private.write_audit();
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select, delete on public.feedback to authenticated;
grant insert (category, message, rating) on public.feedback to authenticated;
grant update (status, staff_reply) on public.feedback to authenticated;
create policy "feedback_select_own_or_staff" on public.feedback for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy "feedback_insert_own" on public.feedback for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "feedback_update_staff" on public.feedback for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "feedback_delete_own" on public.feedback for delete to authenticated
  using (user_id = (select auth.uid()));
