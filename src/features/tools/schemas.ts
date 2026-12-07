import { z } from 'zod';
import { parseNumber } from './numbers';
import { convert, unitsOf, type UnitGroup } from './units';

type Range = { min: number; max: number; integer?: boolean };

/** Inputs stay strings in the form and are converted only after validation. */
export const numberField = ({ min, max, integer = false }: Range) =>
  z.string().superRefine((value, context) => {
    const fail = (message: string) => context.addIssue({ code: z.ZodIssueCode.custom, message });
    if (!value.trim()) return fail('validation.required');
    const parsed = parseNumber(value);
    if (parsed === null) return fail('tools.invalidNumber');
    if (parsed < min || parsed > max) return fail('tools.outOfRange');
    if (integer && !Number.isInteger(parsed)) fail('tools.wholeNumber');
  });

export const dateField = z.string().refine((value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
    && value >= '1900-01-01' && value <= '2200-12-31';
}, 'tools.invalidDate');

export const LIMITS = {
  money: { min: 0, max: 1e12 },
  principal: { min: 1, max: 1e10 },
  percent: { min: 0, max: 100 },
  months: { min: 1, max: 600, integer: true },
  years: { min: 1, max: 50, integer: true },
  any: { min: -1e12, max: 1e12 },
  units: { min: 0, max: 1e6 },
  rate: { min: 0, max: 1000 },
} satisfies Record<string, Range>;

const optionalNumber = (range: Range) =>
  z.string().superRefine((value, context) => {
    if (!value.trim()) return;
    const result = numberField(range).safeParse(value);
    if (!result.success) context.addIssue({ code: z.ZodIssueCode.custom, message: result.error.issues[0]!.message });
  });

export const MAX_SLABS = 10;

export const electricitySchema = z
  .object({
    units: numberField(LIMITS.units),
    slabs: z.array(z.object({ upTo: optionalNumber(LIMITS.units), rate: numberField(LIMITS.rate) })).min(1).max(MAX_SLABS),
    fixed: optionalNumber(LIMITS.money),
    tax: optionalNumber(LIMITS.percent),
    other: optionalNumber(LIMITS.money),
  })
  .superRefine((values, context) => {
    const fail = (index: number, message: string) =>
      context.addIssue({ code: z.ZodIssueCode.custom, message, path: ['slabs', index, 'upTo'] });
    let previous = 0;
    values.slabs.forEach((slab, index) => {
      const last = index === values.slabs.length - 1;
      if (!slab.upTo.trim()) {
        if (!last) fail(index, 'tools.slabNeedsLimit');
        return;
      }
      const limit = parseNumber(slab.upTo);
      if (limit === null) return;
      if (limit <= previous) fail(index, 'tools.slabOrder');
      previous = limit;
      const units = parseNumber(values.units);
      if (last && units !== null && units > limit) fail(index, 'tools.slabShort');
    });
  });
export type ElectricityValues = z.infer<typeof electricitySchema>;

export const unitSchema = z
  .object({
    group: z.enum(['length', 'weight', 'area', 'volume', 'temperature']),
    value: numberField(LIMITS.any),
    from: z.string(),
    to: z.string(),
  })
  .superRefine((v, context) => {
    const parsed = parseNumber(v.value);
    for (const key of ['from', 'to'] as const) {
      if (!unitsOf(v.group as UnitGroup).includes(v[key])) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: 'validation.required', path: [key] });
        return;
      }
    }
    if (parsed !== null && convert(v.group, parsed, v.from, v.to) === null) {
      const message = v.group === 'temperature' ? 'tools.belowZeroKelvin' : 'tools.negative';
      context.addIssue({ code: z.ZodIssueCode.custom, message, path: ['value'] });
    }
  });
export type UnitValues = z.infer<typeof unitSchema>;
