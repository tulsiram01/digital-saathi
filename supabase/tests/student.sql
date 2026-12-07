\set ON_ERROR_STOP on
\ir helpers.sql
\set a '''30000000-0000-0000-0000-00000000000a'''
\set b '''30000000-0000-0000-0000-00000000000b'''
create function pg_temp.login(who uuid) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', coalesce(who::text, ''), false) $$;
insert into auth.users (id, email) values (:a, 'sa@example.test'), (:b, 'sb@example.test');

-- ---------- A builds a workspace ----------
set role authenticated;
select pg_temp.login(:a);
insert into public.study_plans (title) values ('Semester plan') returning id as plan \gset
insert into public.subjects (name, color, weekly_goal_minutes, study_plan_id) values ('Maths', 'navy', 300, :'plan') returning id as subj \gset
insert into public.subjects (name) values ('Physics') returning id as subj2 \gset
insert into public.timetable_entries (subject_id, weekday, starts_at, ends_at, location) values (:'subj', 1, '09:00', '10:00', 'Room 4');
insert into public.exams (subject_id, title, exam_on) values (:'subj', 'Unit test', current_date + 5);
insert into public.study_notes (subject_id, title, body) values (:'subj', 'Formulas', 'a2 + b2');
insert into public.study_sessions (subject_id, minutes) values (:'subj', 45);
insert into public.tasks (title, subject_id, due_on) values ('Worksheet', :'subj', current_date + 2) returning id as task \gset
select pg_temp.ok((select kind = 'assignment' and remind_days = 1 and completed_at is null from public.tasks where id = :'task'), 'task defaults');

-- ---------- B attacks ----------
select pg_temp.login(:b);
do $$
declare t text; n bigint;
begin
  foreach t in array array['subjects','timetable_entries','exams','study_notes','study_sessions','tasks','study_plans'] loop
    execute format('select count(*) from public.%I', t) into n;
    perform pg_temp.ok(n = 0, 'B cannot read A''s ' || t);
    perform pg_temp.ok(pg_temp.affected(format('delete from public.%I', t)) = 0, 'B cannot delete A''s ' || t);
    perform pg_temp.denied(format('update public.%I set user_id = auth.uid()', t), '42501', 'ownership of ' || t || ' is not writable');
    perform pg_temp.denied(format('insert into public.%I (user_id) values (%L)', t, '30000000-0000-0000-0000-00000000000a'),
      '42501', 'B cannot insert ' || t || ' as A');
  end loop;
end $$;
select pg_temp.denied(format('insert into public.timetable_entries (subject_id, weekday, starts_at, ends_at) values (%L, 2, ''09:00'', ''10:00'')', :'subj'), '23503', 'B cannot schedule A''s subject');
select pg_temp.denied(format('insert into public.exams (subject_id, title, exam_on) values (%L, ''x1'', current_date)', :'subj'), '23503', 'B cannot attach an exam to A''s subject');
select pg_temp.denied(format('insert into public.study_notes (subject_id, title) values (%L, ''x'')', :'subj'), '23503', 'B cannot attach a note to A''s subject');
select pg_temp.denied(format('insert into public.study_sessions (subject_id, minutes) values (%L, 10)', :'subj'), '23503', 'B cannot log time on A''s subject');
select pg_temp.denied(format('insert into public.tasks (title, subject_id) values (''x'', %L)', :'subj'), '23503', 'B cannot attach a task to A''s subject');
select pg_temp.denied(format('insert into public.subjects (name, study_plan_id) values (''Mine'', %L)', :'plan'), '23503', 'B cannot attach a subject to A''s plan');
-- B has their own "Maths": names are unique per user, not globally.
select pg_temp.ok(pg_temp.affected($q$insert into public.subjects (name) values ('Maths')$q$) = 1, 'same subject name is fine for another user');

-- ---------- A: validation ----------
select pg_temp.login(:a);
select pg_temp.denied($q$insert into public.subjects (name) values ('  maths ')$q$, '23505', 'subject names are unique per user, ignoring case and spaces');
select pg_temp.denied($q$insert into public.subjects (name) values ('x')$q$, '23514', 'subject name too short');
select pg_temp.denied($q$insert into public.subjects (name, color) values ('Chem', 'pink')$q$, '23514', 'unknown colour rejected');
select pg_temp.denied($q$insert into public.subjects (name, weekly_goal_minutes) values ('Chem', -1)$q$, '23514', 'negative goal rejected');
select pg_temp.denied(format('insert into public.timetable_entries (subject_id, weekday, starts_at, ends_at) values (%L, 8, ''09:00'', ''10:00'')', :'subj'), '23514', 'weekday must be 1-7');
select pg_temp.denied(format('insert into public.timetable_entries (subject_id, weekday, starts_at, ends_at) values (%L, 2, ''10:00'', ''10:00'')', :'subj'), '23514', 'class must end after it starts');
select pg_temp.denied($q$insert into public.timetable_entries (weekday, starts_at, ends_at) values (2, '09:00', '10:00')$q$, '23502', 'a class needs a subject');
select pg_temp.denied(format('insert into public.study_sessions (subject_id, minutes) values (%L, 0)', :'subj'), '23514', 'zero minutes rejected');
select pg_temp.denied(format('insert into public.study_sessions (subject_id, minutes) values (%L, 1441)', :'subj'), '23514', 'more than a day rejected');
select pg_temp.denied($q$insert into public.exams (title, exam_on) values ('Final', null)$q$, '23502', 'exam needs a date');
select pg_temp.denied($q$insert into public.exams (title, exam_on, remind_days) values ('Final', current_date, 61)$q$, '23514', 'reminder window capped');
select pg_temp.denied($q$insert into public.tasks (title, kind) values ('x', 'exam')$q$, '23514', 'unknown task kind rejected');
select pg_temp.denied($q$insert into public.tasks (title, remind_days) values ('x', 31)$q$, '23514', 'task reminder window capped');
select pg_temp.denied($q$insert into public.study_notes (title, body) values ('Big', repeat('a', 20001))$q$, '23514', 'note size capped');

-- ---------- completion time belongs to the database ----------
select pg_temp.denied(format('update public.tasks set completed_at = now() where id = %L', :'task'), '42501', 'client cannot write completed_at');
select pg_temp.ok(pg_temp.affected(format('update public.tasks set status = ''done'' where id = %L', :'task')) = 1, 'task can be completed');
select pg_temp.ok((select completed_at is not null from public.tasks where id = :'task'), 'completion time is set');
select completed_at as first_done from public.tasks where id = :'task' \gset
select pg_temp.ok(pg_temp.affected(format('update public.tasks set title = ''Worksheet 2'' where id = %L', :'task')) = 1, 'done task can be renamed');
select pg_temp.ok((select completed_at = :'first_done'::timestamptz from public.tasks where id = :'task'), 'editing a done task keeps its completion time');
select pg_temp.ok(pg_temp.affected(format('update public.tasks set status = ''pending'' where id = %L', :'task')) = 1, 'task can be reopened');
select pg_temp.ok((select completed_at is null from public.tasks where id = :'task'), 'reopening clears completion time');
select pg_temp.ok(pg_temp.affected($q$insert into public.tasks (title, status) values ('Born done', 'done')$q$) = 1, 'task can be created done');
select pg_temp.ok((select completed_at is not null from public.tasks where title = 'Born done'), 'task created done has a completion time');

-- ---------- anonymous ----------
reset role;
set role anon;
select pg_temp.login(null);
select pg_temp.denied($q$select * from public.subjects$q$, '42501', 'visitor cannot read subjects');
select pg_temp.denied($q$select * from public.exams$q$, '42501', 'visitor cannot read exams');
select pg_temp.denied($q$insert into public.study_sessions (minutes) values (5)$q$, '42501', 'visitor cannot log study time');

-- ---------- deleting a subject ----------
reset role;
set role authenticated;
select pg_temp.login(:a);
select pg_temp.ok(pg_temp.affected(format('delete from public.subjects where id = %L', :'subj')) = 1, 'owner can delete a subject');
select pg_temp.ok((select count(*) = 0 from public.timetable_entries), 'its timetable entries go with it');
select pg_temp.ok((select count(*) = 1 and bool_and(subject_id is null) from public.exams), 'exams are kept without a subject');
select pg_temp.ok((select count(*) = 1 and bool_and(subject_id is null) from public.study_notes), 'notes are kept without a subject');
select pg_temp.ok((select count(*) = 1 and bool_and(subject_id is null) from public.study_sessions), 'study time is kept without a subject');
select pg_temp.ok((select count(*) = 2 and bool_and(subject_id is null) from public.tasks), 'tasks are kept without a subject');
select pg_temp.ok(pg_temp.affected($q$update public.exams set title = 'Renamed exam'$q$) = 1, 'owner edits an exam');
select pg_temp.ok((select updated_at >= created_at from public.exams), 'updated_at is maintained');

-- ---------- account deletion ----------
reset role;
delete from auth.users where id in (:a, :b);
select pg_temp.ok((select count(*) = 0 from public.subjects) and (select count(*) = 0 from public.exams)
  and (select count(*) = 0 from public.study_notes) and (select count(*) = 0 from public.study_sessions)
  and (select count(*) = 0 from public.timetable_entries), 'account deletion removes the whole workspace');
