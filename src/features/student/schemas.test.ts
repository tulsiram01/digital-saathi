import { describe, expect, it } from 'vitest';
import { examSchema, noteSchema, planSchema, sessionSchema, slotSchema, subjectSchema, taskSchema } from './schemas';

const msg = (r: { success: boolean; error?: { issues: { message: string }[] } }) => (r.success ? null : r.error?.issues[0]?.message);
const id = '11111111-1111-4111-8111-111111111111';

describe('student schemas', () => {
  it('accepts a subject and rejects bad names, colours and goals', () => {
    const ok = { name: 'Maths', color: 'navy', weekly_goal_minutes: '300', study_plan_id: '' };
    expect(subjectSchema.safeParse(ok).success).toBe(true);
    expect(msg(subjectSchema.safeParse({ ...ok, name: 'M' }))).toBe('student.validation.required');
    expect(subjectSchema.safeParse({ ...ok, color: 'pink' }).success).toBe(false);
    expect(msg(subjectSchema.safeParse({ ...ok, weekly_goal_minutes: '-5' }))).toBe('student.validation.number');
    expect(msg(subjectSchema.safeParse({ ...ok, weekly_goal_minutes: '7000' }))).toBe('student.validation.range');
  });
  it('validates assignments', () => {
    const ok = { title: 'Essay', notes: '', due_on: '2026-12-10', priority: 'high', status: 'pending', subject_id: '', study_plan_id: '', remind_days: '2' };
    expect(taskSchema.safeParse(ok).success).toBe(true);
    expect(taskSchema.safeParse({ ...ok, due_on: '' }).success).toBe(true);
    expect(msg(taskSchema.safeParse({ ...ok, due_on: '2026-02-30' }))).toBe('student.validation.date');
    expect(msg(taskSchema.safeParse({ ...ok, title: '  ' }))).toBe('student.validation.required');
    expect(msg(taskSchema.safeParse({ ...ok, remind_days: '31' }))).toBe('student.validation.range');
    expect(taskSchema.safeParse({ ...ok, priority: 'urgent' }).success).toBe(false);
  });
  it('validates class times', () => {
    const ok = { subject_id: id, weekday: '1', starts_at: '09:00', ends_at: '10:00', location: '', notes: '' };
    expect(slotSchema.safeParse(ok).success).toBe(true);
    expect(msg(slotSchema.safeParse({ ...ok, ends_at: '09:00' }))).toBe('student.validation.endBeforeStart');
    expect(msg(slotSchema.safeParse({ ...ok, starts_at: '25:00' }))).toBe('student.validation.time');
    expect(msg(slotSchema.safeParse({ ...ok, weekday: '8' }))).toBe('student.validation.required');
    expect(msg(slotSchema.safeParse({ ...ok, subject_id: '' }))).toBe('student.validation.required');
  });
  it('validates exams', () => {
    const ok = { title: 'Unit test', exam_on: '2026-12-20', starts_at: '', location: '', notes: '', subject_id: '', remind_days: '7' };
    expect(examSchema.safeParse(ok).success).toBe(true);
    expect(msg(examSchema.safeParse({ ...ok, exam_on: '' }))).toBe('student.validation.date');
    expect(msg(examSchema.safeParse({ ...ok, remind_days: '61' }))).toBe('student.validation.range');
    expect(examSchema.safeParse({ ...ok, starts_at: '10:30' }).success).toBe(true);
  });
  it('validates notes, sessions and plans', () => {
    expect(noteSchema.safeParse({ title: 'T', body: '', subject_id: '', pinned: false }).success).toBe(true);
    expect(msg(noteSchema.safeParse({ title: 'T', body: 'a'.repeat(20001), subject_id: '', pinned: false }))).toBe('student.validation.tooLong');
    const session = { subject_id: '', studied_on: '2026-12-04', minutes: '45', notes: '' };
    expect(sessionSchema.safeParse(session).success).toBe(true);
    expect(msg(sessionSchema.safeParse({ ...session, minutes: '0' }))).toBe('student.validation.range');
    expect(msg(sessionSchema.safeParse({ ...session, minutes: '1.5' }))).toBe('student.validation.number');
    expect(planSchema.safeParse({ title: 'Boards', description: '', starts_on: '2026-12-01', ends_on: '2026-12-31' }).success).toBe(true);
    expect(msg(planSchema.safeParse({ title: 'Boards', description: '', starts_on: '2026-12-31', ends_on: '2026-12-01' }))).toBe('student.validation.endBeforeStart');
  });
});
