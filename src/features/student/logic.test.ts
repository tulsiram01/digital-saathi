import { describe, expect, it } from 'vitest';
import { cgpa, cgpaToPercentage, marksNeeded, overallPercentage } from './calc';
import {
  addDays, clashesWith, completion, daysBetween, dueReminders, dueState, filterTasks, groupByDate, hhmm, isIsoDate, isoWeekday, isTime,
  lastSevenDays, monthGrid, shiftMonth, slotsForDay, sortTasks, startOfWeek, studyStreak, toIsoDate, weeklyProgress,
} from './logic';

const task = (over: Partial<Parameters<typeof dueReminders>[0][number]> & { subject_id?: string | null }) =>
  ({ id: 't', title: 'T', due_on: null, status: 'pending', remind_days: 1, subject_id: null, ...over });

describe('dates', () => {
  it('uses local calendar dates', () => expect(toIsoDate(new Date(2026, 11, 4, 1, 0))).toBe('2026-12-04'));
  it('validates real dates only', () => {
    expect(isIsoDate('2026-02-28')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('26-02-28')).toBe(false);
  });
  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });
  it('counts days between dates', () => {
    expect(daysBetween('2026-12-04', '2026-12-10')).toBe(6);
    expect(daysBetween('2026-12-04', '2026-12-01')).toBe(-3);
  });
  it('uses ISO weekdays with Monday first', () => {
    expect(isoWeekday('2026-12-04')).toBe(5); // Friday
    expect(isoWeekday('2026-12-06')).toBe(7); // Sunday
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30');
    expect(startOfWeek('2026-11-30')).toBe('2026-11-30');
  });
  it('trims database times and validates input', () => {
    expect(hhmm('09:30:00')).toBe('09:30');
    expect(hhmm(null)).toBe('');
    expect(isTime('23:59')).toBe(true);
    expect(isTime('24:00')).toBe(false);
    expect(isTime('9:30')).toBe(false);
  });
});

describe('reminders', () => {
  const today = '2026-12-04';
  it('shows tasks inside their window, overdue ones, and hides done or undated ones', () => {
    const tasks = [
      task({ id: 'a', due_on: '2026-12-05' }),
      task({ id: 'b', due_on: '2026-12-07' }),
      task({ id: 'c', due_on: '2026-12-01' }),
      task({ id: 'd', due_on: '2026-12-04', status: 'done' }),
      task({ id: 'e' }),
      task({ id: 'f', due_on: '2026-12-09', remind_days: 5 }),
    ];
    expect(dueReminders(tasks, [], today).map((r) => r.id)).toEqual(['c', 'a', 'f']);
    expect(dueReminders(tasks, [], today)[0]?.daysLeft).toBe(-3);
  });
  it('shows exams only from their window until the exam day', () => {
    const exams = [
      { id: 'x', title: 'X', exam_on: '2026-12-10', remind_days: 7 },
      { id: 'y', title: 'Y', exam_on: '2026-12-20', remind_days: 7 },
      { id: 'z', title: 'Z', exam_on: '2026-12-03', remind_days: 7 },
    ];
    expect(dueReminders([], exams, today).map((r) => r.id)).toEqual(['x']);
  });
  it('classifies due state', () => {
    expect(dueState({ due_on: '2026-12-03', status: 'pending' }, today)).toBe('overdue');
    expect(dueState({ due_on: today, status: 'pending' }, today)).toBe('today');
    expect(dueState({ due_on: '2026-12-07', status: 'pending' }, today)).toBe('soon');
    expect(dueState({ due_on: '2026-12-08', status: 'pending' }, today)).toBe('later');
    expect(dueState({ due_on: null, status: 'pending' }, today)).toBe('none');
    expect(dueState({ due_on: '2026-12-01', status: 'done' }, today)).toBe('done');
  });
});

describe('task list', () => {
  it('sorts pending by date, undated after dated, done last', () => {
    const sorted = sortTasks([
      task({ id: '1', title: 'done', status: 'done', due_on: '2026-01-01' }),
      task({ id: '2', title: 'undated' }),
      task({ id: '3', title: 'late', due_on: '2026-12-09' }),
      task({ id: '4', title: 'early', due_on: '2026-12-05' }),
    ]);
    expect(sorted.map((t) => t.id)).toEqual(['4', '3', '2', '1']);
  });
  it('filters by text (case-insensitive, literal), status and subject', () => {
    const list = [
      task({ id: 'a', title: 'Algebra worksheet', subject_id: 's1', due_on: '2026-12-01' }),
      task({ id: 'b', title: '100% sure?', subject_id: 's2', status: 'done' }),
    ];
    const base = { query: '', status: 'all' as const, subjectId: '', today: '2026-12-04' };
    expect(filterTasks(list, { ...base, query: 'ALGEBRA' }).map((t) => t.id)).toEqual(['a']);
    expect(filterTasks(list, { ...base, query: '%' }).map((t) => t.id)).toEqual(['b']);
    expect(filterTasks(list, { ...base, status: 'open' }).map((t) => t.id)).toEqual(['a']);
    expect(filterTasks(list, { ...base, status: 'done' }).map((t) => t.id)).toEqual(['b']);
    expect(filterTasks(list, { ...base, status: 'overdue' }).map((t) => t.id)).toEqual(['a']);
    expect(filterTasks(list, { ...base, subjectId: 's2' }).map((t) => t.id)).toEqual(['b']);
  });
});

describe('timetable', () => {
  const slot = (id: string, weekday: number, s: string, e: string) => ({ id, weekday, starts_at: s, ends_at: e });
  it('orders a day by start time', () => {
    const list = [slot('b', 1, '11:00:00', '12:00:00'), slot('a', 1, '09:00:00', '10:00:00'), slot('c', 2, '08:00:00', '09:00:00')];
    expect(slotsForDay(list, 1).map((s) => s.id)).toEqual(['a', 'b']);
  });
  it('detects overlaps but not touching classes or other days', () => {
    const a = slot('a', 1, '09:00', '10:00');
    expect(clashesWith(a, [slot('b', 1, '09:30', '10:30'), slot('c', 1, '10:00', '11:00'), slot('d', 2, '09:00', '10:00'), a]).map((s) => s.id)).toEqual(['b']);
    expect(clashesWith(a, [slot('e', 1, '09:00:00', '10:00:00')]).map((s) => s.id)).toEqual(['e']);
  });
});

describe('calendar', () => {
  it('builds Monday-first weeks that cover the month', () => {
    const weeks = monthGrid(2026, 12);
    expect(weeks[0]?.[0]?.date).toBe('2026-11-30');
    expect(weeks.at(-1)?.at(-1)?.date).toBe('2027-01-03');
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks.flat().filter((d) => d.inMonth)).toHaveLength(31);
  });
  it('handles a month that starts on Monday and February in a leap year', () => {
    expect(monthGrid(2026, 6)[0]?.[0]).toEqual({ date: '2026-06-01', inMonth: true });
    expect(monthGrid(2028, 2).flat().filter((d) => d.inMonth)).toHaveLength(29);
  });
  it('shifts months across years', () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });
  it('groups items by date and skips undated ones', () => {
    const map = groupByDate([{ d: 'x' }, { d: 'x' }, { d: null }, { d: 'y' }], (i) => i.d);
    expect(map.get('x')).toHaveLength(2);
    expect(map.size).toBe(2);
  });
});

describe('progress', () => {
  const subjects = [{ id: 'm', name: 'Maths', weekly_goal_minutes: 120 }, { id: 'p', name: 'Physics', weekly_goal_minutes: 0 }];
  const sessions = [
    { subject_id: 'm', studied_on: '2026-12-01', minutes: 90 },
    { subject_id: 'm', studied_on: '2026-12-03', minutes: 60 },
    { subject_id: 'p', studied_on: '2026-12-02', minutes: 30 },
    { subject_id: null, studied_on: '2026-12-02', minutes: 15 },
    { subject_id: 'm', studied_on: '2026-11-29', minutes: 500 },
  ];
  it('totals the week per subject, caps the goal at 100% and keeps no-goal subjects honest', () => {
    const { rows, total } = weeklyProgress(sessions, subjects, '2026-11-30');
    expect(total).toBe(195);
    expect(rows[0]).toEqual({ subjectId: 'm', minutes: 150, goal: 120, percent: 100 });
    expect(rows[1]).toEqual({ subjectId: 'p', minutes: 30, goal: 0, percent: null });
    expect(rows[2]).toEqual({ subjectId: null, minutes: 15, goal: 0, percent: null });
  });
  it('lists the last seven days oldest first', () => {
    const days = lastSevenDays(sessions, '2026-12-04');
    expect(days[0]?.date).toBe('2026-11-28');
    expect(days.at(-1)?.date).toBe('2026-12-04');
    expect(days.find((d) => d.date === '2026-12-02')?.minutes).toBe(45);
  });
  it('counts streaks, allowing a day that has not been studied yet', () => {
    expect(studyStreak(sessions, '2026-12-04')).toBe(3);
    expect(studyStreak(sessions, '2026-12-05')).toBe(0);
    expect(studyStreak([...sessions, { subject_id: 'm', studied_on: '2026-12-04', minutes: 5 }], '2026-12-04')).toBe(4);
    expect(studyStreak([], '2026-12-04')).toBe(0);
  });
  it('computes task completion', () => {
    expect(completion([{ status: 'done' }, { status: 'pending' }, { status: 'done' }, { status: 'in_progress' }])).toEqual({ done: 2, total: 4, percent: 50 });
    expect(completion([])).toEqual({ done: 0, total: 0, percent: 0 });
  });
});

describe('cgpa and marks', () => {
  it('weights grade points by credits', () => {
    expect(cgpa([{ credits: 4, points: 9 }, { credits: 2, points: 6 }, { credits: 3, points: 8 }])).toBe(8);
    expect(cgpa([{ credits: 3, points: 7.5 }])).toBe(7.5);
    expect(cgpa([])).toBeNull();
    expect(cgpa([{ credits: 0, points: 9 }])).toBeNull();
  });
  it('converts only with the multiplier the student supplies', () => expect(cgpaToPercentage(8.2, 9.5)).toBe(77.9));
  it('computes overall percentage across subjects', () => {
    expect(overallPercentage([{ obtained: 45, max: 50 }, { obtained: 70, max: 100 }])).toEqual({ obtained: 115, max: 150, percent: 76.67 });
    expect(overallPercentage([])).toBeNull();
  });
  it('finds the marks still needed for a target', () => {
    expect(marksNeeded([{ obtained: 60, max: 100 }], 100, 70)).toEqual({ needed: 80, possible: true });
    expect(marksNeeded([{ obtained: 20, max: 100 }], 50, 90)).toEqual({ needed: 115, possible: false });
    expect(marksNeeded([{ obtained: 90, max: 100 }], 100, 40)).toEqual({ needed: 0, possible: true });
    expect(marksNeeded([], 0, 50)).toBeNull();
  });
});
