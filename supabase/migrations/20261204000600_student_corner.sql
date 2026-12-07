-- Module 06: student workspace. Every row belongs to one user and is reachable only by that user.
-- Existing tables: study_plans (a goal such as "Board exams" with a date range) and tasks (assignments and study to-dos).
-- New tables are the minimum the features need: subjects, timetable_entries, exams, study_notes, study_sessions.

-- ---------- tasks: assignment fields ----------
alter table public.tasks
  add column subject_id uuid,
  add column kind text not null default 'assignment' check (kind in ('assignment', 'study')),
  add column remind_days smallint not null default 1 check (remind_days between 0 and 30),
  add column completed_at timestamptz;

-- ---------- subjects ----------
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  study_plan_id uuid,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  color text not null default 'teal' check (color in ('teal', 'navy', 'amber', 'rose', 'violet', 'green')),
  weekly_goal_minutes integer not null default 0 check (weekly_goal_minutes between 0 and 6000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (study_plan_id, user_id) references public.study_plans (id, user_id) on delete set null (study_plan_id)
);
create unique index subjects_name_idx on public.subjects (user_id, lower(btrim(name)));
create index subjects_plan_idx on public.subjects (study_plan_id, user_id);

-- Tasks point at subjects (same owner enforced by the composite key). Deleting a subject keeps the task.
alter table public.tasks
  add constraint tasks_subject_fk foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id);
create index tasks_subject_idx on public.tasks (subject_id, user_id);

-- ---------- weekly timetable ----------
create table public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null,
  weekday smallint not null check (weekday between 1 and 7), -- ISO: 1 = Monday ... 7 = Sunday
  starts_at time not null,
  ends_at time not null,
  location text check (char_length(location) <= 80),
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete cascade
);
create index timetable_entries_idx on public.timetable_entries (user_id, weekday, starts_at);
create index timetable_entries_subject_idx on public.timetable_entries (subject_id, user_id);

-- ---------- exams ----------
create table public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid,
  title text not null check (char_length(btrim(title)) between 2 and 160),
  exam_on date not null,
  starts_at time,
  location text check (char_length(location) <= 80),
  notes text check (char_length(notes) <= 1000),
  remind_days smallint not null default 7 check (remind_days between 0 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
create index exams_idx on public.exams (user_id, exam_on);
create index exams_subject_idx on public.exams (subject_id, user_id);

-- ---------- notes ----------
create table public.study_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  body text not null default '' check (char_length(body) <= 20000),
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
create index study_notes_idx on public.study_notes (user_id, pinned desc, updated_at desc);
create index study_notes_subject_idx on public.study_notes (subject_id, user_id);

-- ---------- study sessions (feeds the progress tracker) ----------
create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid,
  studied_on date not null default current_date,
  minutes integer not null check (minutes between 1 and 1440),
  notes text check (char_length(notes) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
create index study_sessions_idx on public.study_sessions (user_id, studied_on desc);
create index study_sessions_subject_idx on public.study_sessions (subject_id, user_id);

-- ---------- completion time is set by the database, never by the client ----------
create function private.task_completion() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'done' then
    if tg_op = 'INSERT' or old.status <> 'done' then new.completed_at := now(); else new.completed_at := old.completed_at; end if;
  else
    new.completed_at := null;
  end if;
  return new;
end $$;
create trigger tasks_completion before insert or update on public.tasks
  for each row execute function private.task_completion();
-- Done tasks that existed before this module get a completion time so counts are consistent.
update public.tasks set completed_at = updated_at where status = 'done' and completed_at is null;

-- ---------- owner-only security, applied identically to every new table ----------
create function pg_temp.own_rows(tbl text, cols text) returns void language plpgsql as $f$
begin
  execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', tbl || '_set_updated_at', tbl);
  execute format('alter table public.%I enable row level security', tbl);
  execute format('revoke all on public.%I from anon, authenticated', tbl);
  execute format('grant select, delete on public.%I to authenticated', tbl);
  execute format('grant insert (%s) on public.%I to authenticated', cols, tbl);
  execute format('grant update (%s) on public.%I to authenticated', cols, tbl);
  execute format('create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))', tbl || '_select_own', tbl);
  execute format('create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', tbl || '_insert_own', tbl);
  execute format('create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))', tbl || '_delete_own', tbl);
  execute format('create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', tbl || '_update_own', tbl);
end $f$;

select pg_temp.own_rows('subjects', 'study_plan_id, name, color, weekly_goal_minutes');
select pg_temp.own_rows('timetable_entries', 'subject_id, weekday, starts_at, ends_at, location, notes');
select pg_temp.own_rows('exams', 'subject_id, title, exam_on, starts_at, location, notes, remind_days');
select pg_temp.own_rows('study_notes', 'subject_id, title, body, pinned');
select pg_temp.own_rows('study_sessions', 'subject_id, studied_on, minutes, notes');

grant insert (subject_id, kind, remind_days) on public.tasks to authenticated;
grant update (subject_id, kind, remind_days) on public.tasks to authenticated;
