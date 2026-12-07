import { z } from 'zod';
import { isIsoDate, isTime } from './logic';

export const COLORS = ['teal', 'navy', 'amber', 'rose', 'violet', 'green'] as const;
export const PRIORITIES = ['low', 'medium', 'high'] as const;
export const TASK_STATUSES = ['pending', 'in_progress', 'done'] as const;

const required = (max: number) => z.string().trim().min(2, 'student.validation.required').max(max, 'student.validation.tooLong');
const optional = (max: number) => z.string().trim().max(max, 'student.validation.tooLong');
const optionalDate = z.string().refine((v) => v === '' || isIsoDate(v), 'student.validation.date');
const requiredDate = z.string().refine((v) => isIsoDate(v), 'student.validation.date');
const time = z.string().refine(isTime, 'student.validation.time');
const optionalTime = z.string().refine((v) => v === '' || isTime(v), 'student.validation.time');
/** Number inputs arrive as strings from the form. */
const wholeNumber = (min: number, max: number) =>
  z.string().trim().regex(/^\d+$/, 'student.validation.number').refine((v) => Number(v) >= min && Number(v) <= max, 'student.validation.range');
const subjectId = z.string().refine((v) => v === '' || /^[0-9a-f-]{36}$/i.test(v), 'student.validation.required');

export const subjectSchema = z.object({
  name: required(80),
  color: z.enum(COLORS),
  weekly_goal_minutes: wholeNumber(0, 6000),
  study_plan_id: subjectId,
});
export const planSchema = z.object({ title: required(160), description: optional(2000), starts_on: optionalDate, ends_on: optionalDate })
  .refine((v) => !v.starts_on || !v.ends_on || v.ends_on >= v.starts_on, { path: ['ends_on'], message: 'student.validation.endBeforeStart' });

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'student.validation.required').max(200, 'student.validation.tooLong'),
  notes: optional(2000),
  due_on: optionalDate,
  priority: z.enum(PRIORITIES),
  status: z.enum(TASK_STATUSES),
  subject_id: subjectId,
  study_plan_id: subjectId,
  remind_days: wholeNumber(0, 30),
});

export const slotSchema = z.object({
  subject_id: z.string().min(1, 'student.validation.required'),
  weekday: z.string().regex(/^[1-7]$/, 'student.validation.required'),
  starts_at: time,
  ends_at: time,
  location: optional(80),
  notes: optional(500),
}).refine((v) => !isTime(v.starts_at) || !isTime(v.ends_at) || v.ends_at > v.starts_at, { path: ['ends_at'], message: 'student.validation.endBeforeStart' });

export const examSchema = z.object({
  title: required(160),
  exam_on: requiredDate,
  starts_at: optionalTime,
  location: optional(80),
  notes: optional(1000),
  subject_id: subjectId,
  remind_days: wholeNumber(0, 60),
});

export const noteSchema = z.object({
  title: z.string().trim().min(1, 'student.validation.required').max(160, 'student.validation.tooLong'),
  body: z.string().max(20000, 'student.validation.tooLong'),
  subject_id: subjectId,
  pinned: z.boolean(),
});

export const sessionSchema = z.object({
  subject_id: subjectId,
  studied_on: requiredDate,
  minutes: wholeNumber(1, 1440),
  notes: optional(300),
});

export type SubjectForm = z.infer<typeof subjectSchema>;
export type PlanForm = z.infer<typeof planSchema>;
export type TaskForm = z.infer<typeof taskSchema>;
export type SlotForm = z.infer<typeof slotSchema>;
export type ExamForm = z.infer<typeof examSchema>;
export type NoteForm = z.infer<typeof noteSchema>;
export type SessionForm = z.infer<typeof sessionSchema>;

export const blank = (v: string): string | null => (v === '' ? null : v);
