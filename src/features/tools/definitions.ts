import { z } from 'zod';
import { age, dateDifference, discount, emi, gst, percentChange, percentOf, whatPercent } from './calc';
import { num, parseNumber } from './numbers';
import { dateField, LIMITS, numberField } from './schemas';

export type Field = {
  name: string;
  labelKey: string;
  type: 'number' | 'date' | 'select' | 'checkbox';
  range?: { min: number; max: number };
  options?: { value: string; labelKey: string }[];
};
export type Line = { labelKey: string; value: number | string; format: 'money' | 'number' | 'percent' };
export type Values = Record<string, string>;
export type SimpleCalculator = {
  fields: Field[];
  schema: z.ZodType<Values, Values>;
  defaults: () => Values;
  compute: (values: Values) => Line[];
};

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
const money = (labelKey: string, value: number): Line => ({ labelKey, value, format: 'money' });
const count = (labelKey: string, value: number): Line => ({ labelKey, value, format: 'number' });
const input = (name: string, labelKey: string, range: { min: number; max: number }): Field => ({
  name,
  labelKey,
  type: 'number',
  range,
});
const choice = (name: string, labelKey: string, options: [string, string][]): Field => ({
  name,
  labelKey,
  type: 'select',
  options: options.map(([value, key]) => ({ value, labelKey: key })),
});

export const SIMPLE_CALCULATORS = {
  age: {
    fields: [
      { name: 'birth', labelKey: 'tools.birth', type: 'date' },
      { name: 'on', labelKey: 'tools.onDate', type: 'date' },
    ],
    schema: z
      .object({ birth: dateField, on: dateField })
      .refine((v) => v.birth <= v.on, { path: ['birth'], message: 'tools.birthAfter' }),
    defaults: () => ({ birth: '', on: today() }),
    compute: (v) => {
      const r = age(v.birth ?? '', v.on ?? '');
      return r
        ? [
            count('tools.years', r.years),
            count('tools.monthsPart', r.months),
            count('tools.days', r.days),
            count('tools.totalDays', r.totalDays),
          ]
        : [];
    },
  },
  emi: {
    fields: [
      input('principal', 'tools.principal', LIMITS.principal),
      input('rate', 'tools.annualRate', LIMITS.percent),
      { name: 'tenure', labelKey: 'tools.tenure', type: 'number' },
      choice('tenureUnit', 'tools.tenureUnit', [
        ['years', 'tools.yearsUnit'],
        ['months', 'tools.monthsUnit'],
      ]),
    ],
    schema: z
      .object({
        principal: numberField(LIMITS.principal),
        rate: numberField(LIMITS.percent),
        tenure: z.string(),
        tenureUnit: z.enum(['years', 'months']),
      })
      .superRefine((v, context) => {
        // The allowed tenure depends on whether it is typed in years or months.
        const result = numberField(v.tenureUnit === 'years' ? LIMITS.years : LIMITS.months).safeParse(v.tenure);
        if (!result.success) {
          const message =
            result.error.issues[0]!.message === 'tools.outOfRange'
              ? 'tools.tenureRange'
              : result.error.issues[0]!.message;
          context.addIssue({ code: z.ZodIssueCode.custom, path: ['tenure'], message });
        }
      }),
    defaults: () => ({ principal: '', rate: '', tenure: '', tenureUnit: 'years' }),
    compute: (v) => {
      const months = num(v.tenure) * (v.tenureUnit === 'years' ? 12 : 1);
      const r = emi(num(v.principal), num(v.rate), months);
      return [
        money('tools.monthly', r.monthly),
        money('tools.interest', r.interest),
        money('tools.totalPayment', r.total),
        count('tools.months', months),
      ];
    },
  },
  gst: {
    fields: [
      input('amount', 'tools.amount', LIMITS.money),
      input('rate', 'tools.gstRate', LIMITS.percent),
      choice('mode', 'tools.mode', [
        ['exclusive', 'tools.exclusive'],
        ['inclusive', 'tools.inclusive'],
      ]),
    ],
    schema: z.object({
      amount: numberField(LIMITS.money),
      rate: numberField(LIMITS.percent),
      mode: z.enum(['exclusive', 'inclusive']),
    }),
    // No default rate: rates depend on the item and change.
    defaults: () => ({ amount: '', rate: '', mode: 'exclusive' }),
    compute: (v) => {
      const r = gst(num(v.amount), num(v.rate), v.mode === 'inclusive' ? 'inclusive' : 'exclusive');
      return [money('tools.net', r.net), money('tools.tax', r.tax), money('tools.gross', r.gross)];
    },
  },
  percentage: {
    fields: [
      choice('mode', 'tools.mode', [
        ['of', 'tools.modeOf'],
        ['what', 'tools.modeWhat'],
        ['change', 'tools.modeChange'],
      ]),
      input('a', 'tools.valueA', LIMITS.any),
      input('b', 'tools.valueB', LIMITS.any),
    ],
    schema: z
      .object({ mode: z.enum(['of', 'what', 'change']), a: numberField(LIMITS.any), b: numberField(LIMITS.any) })
      .superRefine((v, context) => {
        const zero = (path: 'a' | 'b') =>
          context.addIssue({ code: z.ZodIssueCode.custom, path: [path], message: 'tools.notZero' });
        if (v.mode === 'what' && parseNumber(v.b) === 0) zero('b');
        if (v.mode === 'change' && parseNumber(v.a) === 0) zero('a');
      }),
    defaults: () => ({ mode: 'of', a: '', b: '' }),
    compute: (v) => {
      if (v.mode === 'what')
        return [{ labelKey: 'tools.result', value: whatPercent(num(v.a), num(v.b)), format: 'percent' }];
      if (v.mode === 'change')
        return [{ labelKey: 'tools.change', value: percentChange(num(v.a), num(v.b)), format: 'percent' }];
      return [count('tools.result', percentOf(num(v.a), num(v.b)))];
    },
  },
  discount: {
    fields: [input('price', 'tools.price', LIMITS.money), input('percent', 'tools.discountPercent', LIMITS.percent)],
    schema: z.object({ price: numberField(LIMITS.money), percent: numberField(LIMITS.percent) }),
    defaults: () => ({ price: '', percent: '' }),
    compute: (v) => {
      const r = discount(num(v.price), num(v.percent));
      return [money('tools.saved', r.saved), money('tools.payable', r.payable)];
    },
  },
  'date-difference': {
    fields: [
      { name: 'first', labelKey: 'tools.firstDate', type: 'date' },
      { name: 'second', labelKey: 'tools.secondDate', type: 'date' },
      choice('includeEnd', 'tools.includeEnd', [
        ['no', 'tools.no'],
        ['yes', 'tools.yes'],
      ]),
    ],
    schema: z.object({ first: dateField, second: dateField, includeEnd: z.enum(['no', 'yes']) }),
    defaults: () => ({ first: today(), second: '', includeEnd: 'no' }),
    compute: (v) => {
      const r = dateDifference(v.first ?? '', v.second ?? '', v.includeEnd === 'yes');
      return [
        count('tools.totalDays', r.totalDays),
        count('tools.weeks', r.weeks),
        count('tools.extraDays', r.remainingDays),
        count('tools.years', r.years),
        count('tools.monthsPart', r.months),
        count('tools.days', r.days),
      ];
    },
  },
} satisfies Record<string, SimpleCalculator>;
