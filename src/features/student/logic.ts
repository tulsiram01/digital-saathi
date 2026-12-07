// Pure date, reminder, calendar and progress logic. "today" is always passed in, as a local YYYY-MM-DD string.

export type IsoDate = string;

const DAY = 86_400_000;
const utc = (iso: IsoDate) => new Date(`${iso}T00:00:00Z`);
const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date of a Date (not UTC: a student at 1 a.m. IST is still on "today"). */
export const toIsoDate = (d: Date): IsoDate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const isIsoDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = utc(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

export function addDays(iso: IsoDate, days: number): IsoDate {
  return new Date(utc(iso).getTime() + days * DAY).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export const daysBetween = (from: IsoDate, to: IsoDate): number => Math.round((utc(to).getTime() - utc(from).getTime()) / DAY);

/** ISO weekday: 1 = Monday ... 7 = Sunday. */
export function isoWeekday(iso: IsoDate): number {
  const d = utc(iso).getUTCDay();
  return d === 0 ? 7 : d;
}

export const startOfWeek = (iso: IsoDate): IsoDate => addDays(iso, 1 - isoWeekday(iso));

export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

/** Postgres returns time as HH:MM:SS; the UI works with HH:MM. */
export const hhmm = (time: string | null | undefined): string => (time ? time.slice(0, 5) : '');

export const isTime = (value: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export function formatMinutes(total: number): { hours: number; minutes: number } {
  const safe = Math.max(0, Math.round(total));
  return { hours: Math.floor(safe / 60), minutes: safe % 60 };
}

// ---------- reminders ----------
export type TaskLike = { id: string; title: string; due_on: string | null; status: string; remind_days: number; kind?: string };
export type ExamLike = { id: string; title: string; exam_on: string; remind_days: number };

export type Reminder = {
  type: 'task' | 'exam';
  id: string;
  title: string;
  date: IsoDate;
  /** Negative when overdue. */
  daysLeft: number;
};

/**
 * What needs attention today. A task appears from `remind_days` before its due date until it is done
 * (overdue tasks stay). An exam appears from `remind_days` before the exam until the day after it.
 * These are in-app reminders: nothing is sent by email or push.
 */
export function dueReminders(tasks: TaskLike[], exams: ExamLike[], today: IsoDate): Reminder[] {
  const out: Reminder[] = [];
  for (const task of tasks) {
    if (task.status === 'done' || !task.due_on) continue;
    const daysLeft = daysBetween(today, task.due_on);
    if (daysLeft <= task.remind_days) out.push({ type: 'task', id: task.id, title: task.title, date: task.due_on, daysLeft });
  }
  for (const exam of exams) {
    const daysLeft = daysBetween(today, exam.exam_on);
    if (daysLeft >= 0 && daysLeft <= exam.remind_days) out.push({ type: 'exam', id: exam.id, title: exam.title, date: exam.exam_on, daysLeft });
  }
  return out.sort((a, b) => a.daysLeft - b.daysLeft || a.title.localeCompare(b.title));
}

export type DueState = 'done' | 'none' | 'overdue' | 'today' | 'soon' | 'later';
export function dueState(task: Pick<TaskLike, 'due_on' | 'status'>, today: IsoDate): DueState {
  if (task.status === 'done') return 'done';
  if (!task.due_on) return 'none';
  const left = daysBetween(today, task.due_on);
  if (left < 0) return 'overdue';
  if (left === 0) return 'today';
  return left <= 3 ? 'soon' : 'later';
}

/** Pending first (overdue, then soonest, undated last), done last. */
export function sortTasks<T extends Pick<TaskLike, 'due_on' | 'status' | 'title'>>(tasks: T[]): T[] {
  const rank = (t: T) => (t.status === 'done' ? 2 : t.due_on ? 0 : 1);
  return [...tasks].sort((a, b) => rank(a) - rank(b) || (a.due_on ?? '').localeCompare(b.due_on ?? '') || a.title.localeCompare(b.title));
}

export type TaskFilter = { query: string; status: 'all' | 'open' | 'done' | 'overdue'; subjectId: string; today: IsoDate };
export function filterTasks<T extends TaskLike & { subject_id: string | null; notes?: string | null }>(tasks: T[], f: TaskFilter): T[] {
  const q = f.query.trim().toLowerCase();
  return tasks.filter((t) => {
    if (f.subjectId && t.subject_id !== f.subjectId) return false;
    if (f.status === 'open' && t.status === 'done') return false;
    if (f.status === 'done' && t.status !== 'done') return false;
    if (f.status === 'overdue' && dueState(t, f.today) !== 'overdue') return false;
    return !q || `${t.title} ${t.notes ?? ''}`.toLowerCase().includes(q);
  });
}

// ---------- timetable ----------
export type Slot = { id: string; weekday: number; starts_at: string; ends_at: string };

export const sortSlots = <T extends Pick<Slot, 'starts_at'>>(slots: T[]): T[] => [...slots].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
export const slotsForDay = <T extends Pick<Slot, 'weekday' | 'starts_at'>>(slots: T[], weekday: number): T[] =>
  sortSlots(slots.filter((s) => s.weekday === weekday));

/** Two classes on the same day clash when their times overlap (touching ends do not clash). */
export function slotsOverlap(a: Slot, b: Slot): boolean {
  return a.id !== b.id && a.weekday === b.weekday && a.starts_at.slice(0, 5) < b.ends_at.slice(0, 5) && b.starts_at.slice(0, 5) < a.ends_at.slice(0, 5);
}
export const clashesWith = (slot: Slot, all: Slot[]): Slot[] => all.filter((other) => slotsOverlap(slot, other));

// ---------- month calendar ----------
export type CalendarDay = { date: IsoDate; inMonth: boolean };

/** Weeks (Monday first) covering the month. `month` is 1-12. */
export function monthGrid(year: number, month: number): CalendarDay[][] {
  const first = `${year}-${pad(month)}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const last = `${year}-${pad(month)}-${pad(lastDay)}`;
  const weeks: CalendarDay[][] = [];
  for (let start = startOfWeek(first); start <= last; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => {
      const date = addDays(start, i);
      return { date, inMonth: date.slice(0, 7) === first.slice(0, 7) };
    }));
  }
  return weeks;
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function groupByDate<T>(items: T[], pick: (item: T) => string | null): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = pick(item);
    if (!key) continue;
    map.set(key, [...(map.get(key) ?? []), item]);
  }
  return map;
}

// ---------- progress ----------
export type SessionLike = { subject_id: string | null; studied_on: string; minutes: number };
export type SubjectLike = { id: string; name: string; weekly_goal_minutes: number };

export type SubjectProgress = { subjectId: string | null; minutes: number; goal: number; /** 0-100, capped; null without a goal. */ percent: number | null };

/** Minutes studied in the week starting `weekStart`, per subject, against each weekly goal. */
export function weeklyProgress(sessions: SessionLike[], subjects: SubjectLike[], weekStart: IsoDate): { rows: SubjectProgress[]; total: number } {
  const weekEnd = addDays(weekStart, 6);
  const inWeek = sessions.filter((s) => s.studied_on >= weekStart && s.studied_on <= weekEnd);
  const rows: SubjectProgress[] = subjects.map((subject) => {
    const minutes = inWeek.filter((s) => s.subject_id === subject.id).reduce((sum, s) => sum + s.minutes, 0);
    const goal = subject.weekly_goal_minutes;
    return { subjectId: subject.id, minutes, goal, percent: goal > 0 ? Math.min(100, Math.round((minutes / goal) * 100)) : null };
  });
  const known = new Set(subjects.map((s) => s.id));
  const other = inWeek.filter((s) => !s.subject_id || !known.has(s.subject_id)).reduce((sum, s) => sum + s.minutes, 0);
  if (other > 0) rows.push({ subjectId: null, minutes: other, goal: 0, percent: null });
  return { rows, total: inWeek.reduce((sum, s) => sum + s.minutes, 0) };
}

/** Minutes per day for the 7 days ending on `today`, oldest first. */
export function lastSevenDays(sessions: SessionLike[], today: IsoDate): { date: IsoDate; minutes: number }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, minutes: sessions.filter((s) => s.studied_on === date).reduce((sum, s) => sum + s.minutes, 0) };
  });
}

/** Consecutive days with any study time, ending today (or yesterday, so the streak is not lost before you study today). */
export function studyStreak(sessions: SessionLike[], today: IsoDate): number {
  const days = new Set(sessions.map((s) => s.studied_on));
  let cursor = days.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (days.has(cursor)) { count += 1; cursor = addDays(cursor, -1); }
  return count;
}

export function completion(tasks: Pick<TaskLike, 'status'>[]): { done: number; total: number; percent: number } {
  const done = tasks.filter((t) => t.status === 'done').length;
  return { done, total: tasks.length, percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0 };
}
