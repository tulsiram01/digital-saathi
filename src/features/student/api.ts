import type { Tables } from '@/lib/database.types';
import { requireSupabase } from '@/lib/supabase';
import { addDays } from './logic';
import { blank, type ExamForm, type NoteForm, type PlanForm, type SessionForm, type SlotForm, type SubjectForm, type TaskForm } from './schemas';

export type Subject = Tables<'subjects'>;
export type Plan = Tables<'study_plans'>;
export type Task = Tables<'tasks'>;
export type Slot = Tables<'timetable_entries'>;
export type Exam = Tables<'exams'>;
export type Note = Tables<'study_notes'>;
export type Session = Tables<'study_sessions'>;

type Result<T> = { data: T | null; error: unknown };
function must<T>({ data, error }: Result<T>): T {
  if (error) throw error;
  return data as T;
}
const db = () => requireSupabase();

// user_id is never sent: the database fills it from the signed-in user and row security checks it.

export const listSubjects = async (): Promise<Subject[]> => must(await db().from('subjects').select('*').order('name')) ?? [];
export const saveSubject = async (id: string | null, v: SubjectForm): Promise<void> => {
  const row = { name: v.name, color: v.color, weekly_goal_minutes: Number(v.weekly_goal_minutes), study_plan_id: blank(v.study_plan_id) };
  must(id ? await db().from('subjects').update(row).eq('id', id) : await db().from('subjects').insert(row));
};
export const deleteSubject = async (id: string): Promise<void> => { must(await db().from('subjects').delete().eq('id', id)); };

export const listPlans = async (): Promise<Plan[]> => must(await db().from('study_plans').select('*').order('created_at', { ascending: false })) ?? [];
export const savePlan = async (id: string | null, v: PlanForm): Promise<void> => {
  const row = { title: v.title, description: blank(v.description), starts_on: blank(v.starts_on), ends_on: blank(v.ends_on) };
  must(id ? await db().from('study_plans').update(row).eq('id', id) : await db().from('study_plans').insert(row));
};
export const deletePlan = async (id: string): Promise<void> => { must(await db().from('study_plans').delete().eq('id', id)); };

export const listTasks = async (): Promise<Task[]> =>
  must(await db().from('tasks').select('*').order('created_at', { ascending: false }).limit(1000)) ?? [];
export const saveTask = async (id: string | null, v: TaskForm, kind: 'assignment' | 'study' = 'assignment'): Promise<void> => {
  const row = {
    title: v.title, notes: blank(v.notes), due_on: blank(v.due_on), priority: v.priority, status: v.status,
    subject_id: blank(v.subject_id), study_plan_id: blank(v.study_plan_id), remind_days: Number(v.remind_days),
  };
  must(id ? await db().from('tasks').update(row).eq('id', id) : await db().from('tasks').insert({ ...row, kind }));
};
/** Complete or reopen: the database sets or clears the completion time. */
export const setTaskDone = async (id: string, done: boolean): Promise<void> => {
  must(await db().from('tasks').update({ status: done ? 'done' : 'pending' }).eq('id', id));
};
export const deleteTask = async (id: string): Promise<void> => { must(await db().from('tasks').delete().eq('id', id)); };

export const listSlots = async (): Promise<Slot[]> =>
  must(await db().from('timetable_entries').select('*').order('weekday').order('starts_at')) ?? [];
export const saveSlot = async (id: string | null, v: SlotForm): Promise<void> => {
  const row = { subject_id: v.subject_id, weekday: Number(v.weekday), starts_at: v.starts_at, ends_at: v.ends_at, location: blank(v.location), notes: blank(v.notes) };
  must(id ? await db().from('timetable_entries').update(row).eq('id', id) : await db().from('timetable_entries').insert(row));
};
export const deleteSlot = async (id: string): Promise<void> => { must(await db().from('timetable_entries').delete().eq('id', id)); };

export const listExams = async (): Promise<Exam[]> => must(await db().from('exams').select('*').order('exam_on')) ?? [];
export const saveExam = async (id: string | null, v: ExamForm): Promise<void> => {
  const row = {
    title: v.title, exam_on: v.exam_on, starts_at: blank(v.starts_at), location: blank(v.location), notes: blank(v.notes),
    subject_id: blank(v.subject_id), remind_days: Number(v.remind_days),
  };
  must(id ? await db().from('exams').update(row).eq('id', id) : await db().from('exams').insert(row));
};
export const deleteExam = async (id: string): Promise<void> => { must(await db().from('exams').delete().eq('id', id)); };

export const listNotes = async (): Promise<Note[]> =>
  must(await db().from('study_notes').select('*').order('pinned', { ascending: false }).order('updated_at', { ascending: false }).limit(500)) ?? [];
export const saveNote = async (id: string | null, v: NoteForm): Promise<void> => {
  const row = { title: v.title, body: v.body, subject_id: blank(v.subject_id), pinned: v.pinned };
  must(id ? await db().from('study_notes').update(row).eq('id', id) : await db().from('study_notes').insert(row));
};
export const deleteNote = async (id: string): Promise<void> => { must(await db().from('study_notes').delete().eq('id', id)); };

/** Last 60 days is enough for the weekly view, the 7-day chart and the streak. */
export const listSessions = async (today: string): Promise<Session[]> =>
  must(await db().from('study_sessions').select('*').gte('studied_on', addDays(today, -60)).order('studied_on', { ascending: false }).limit(1000)) ?? [];
export const saveSession = async (id: string | null, v: SessionForm): Promise<void> => {
  const row = { subject_id: blank(v.subject_id), studied_on: v.studied_on, minutes: Number(v.minutes), notes: blank(v.notes) };
  must(id ? await db().from('study_sessions').update(row).eq('id', id) : await db().from('study_sessions').insert(row));
};
export const deleteSession = async (id: string): Promise<void> => { must(await db().from('study_sessions').delete().eq('id', id)); };

export type Workspace = { subjects: Subject[]; plans: Plan[]; tasks: Task[]; slots: Slot[]; exams: Exam[]; sessions: Session[] };
/** Everything the dashboard needs, in one parallel load. */
export async function loadWorkspace(today: string): Promise<Workspace> {
  const [subjects, plans, tasks, slots, exams, sessions] = await Promise.all([
    listSubjects(), listPlans(), listTasks(), listSlots(), listExams(), listSessions(today),
  ]);
  return { subjects, plans, tasks, slots, exams, sessions };
}
