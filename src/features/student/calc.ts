import { roundTo } from '@/features/tools/numbers';

export type Course = { credits: number; points: number };

/**
 * CGPA = sum(credits x grade points) / sum(credits). Credits and grade points come from the student;
 * no university's grading scheme is built in. Returns null when there is nothing to average.
 */
export function cgpa(courses: Course[]): number | null {
  const credits = courses.reduce((sum, c) => sum + c.credits, 0);
  if (credits <= 0) return null;
  return roundTo(courses.reduce((sum, c) => sum + c.credits * c.points, 0) / credits, 2);
}

/** A multiplier is the student's own university rule (for example "CGPA x 9.5"). None is assumed. */
export const cgpaToPercentage = (value: number, multiplier: number): number => roundTo(value * multiplier, 2);

export type Mark = { obtained: number; max: number };

/** Overall percentage across subjects: total obtained / total maximum. */
export function overallPercentage(marks: Mark[]): { obtained: number; max: number; percent: number } | null {
  const max = marks.reduce((sum, m) => sum + m.max, 0);
  if (max <= 0) return null;
  const obtained = marks.reduce((sum, m) => sum + m.obtained, 0);
  return { obtained: roundTo(obtained, 2), max: roundTo(max, 2), percent: roundTo((obtained / max) * 100, 2) };
}

/** Marks still needed in the remaining papers to reach a target overall percentage (may exceed what is available). */
export function marksNeeded(done: Mark[], remainingMax: number, targetPercent: number): { needed: number; possible: boolean } | null {
  const doneMax = done.reduce((sum, m) => sum + m.max, 0);
  const total = doneMax + remainingMax;
  if (remainingMax <= 0 || total <= 0) return null;
  const needed = roundTo(Math.max(0, (targetPercent / 100) * total - done.reduce((sum, m) => sum + m.obtained, 0)), 2);
  return { needed, possible: needed <= remainingMax };
}
