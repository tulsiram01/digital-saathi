import { describe, expect, it } from 'vitest';
import { filterTools, TOOL_IDS } from './catalog';
import { SIMPLE_CALCULATORS } from './definitions';
import { dateField, electricitySchema, numberField, unitSchema } from './schemas';
import { resultText } from './share';

const message = (result: { success: boolean; error?: { issues: { message: string }[] } }) => result.error?.issues[0]?.message;

describe('input validation', () => {
  it('explains what is wrong with a number', () => {
    const field = numberField({ min: 1, max: 10, integer: true });
    expect(message(field.safeParse(''))).toBe('validation.required');
    expect(message(field.safeParse('ten'))).toBe('tools.invalidNumber');
    expect(message(field.safeParse('11'))).toBe('tools.outOfRange');
    expect(message(field.safeParse('1.5'))).toBe('tools.wholeNumber');
    expect(field.safeParse('5').success).toBe(true);
  });
  it('rejects impossible and out-of-range dates', () => {
    for (const value of ['2026-02-30', '1899-12-31', '2201-01-01', '']) expect(dateField.safeParse(value).success).toBe(false);
    expect(dateField.safeParse('2024-02-29').success).toBe(true);
  });
  it('limits EMI tenure by the chosen unit', () => {
    const base = { principal: '1000', rate: '10' };
    const { schema } = SIMPLE_CALCULATORS.emi;
    expect(schema.safeParse({ ...base, tenure: '60', tenureUnit: 'months' }).success).toBe(true);
    expect(message(schema.safeParse({ ...base, tenure: '60', tenureUnit: 'years' }))).toBe('tools.tenureRange');
  });
  it('blocks division by zero', () => {
    const { schema } = SIMPLE_CALCULATORS.percentage;
    expect(message(schema.safeParse({ mode: 'what', a: '5', b: '0' }))).toBe('tools.notZero');
    expect(message(schema.safeParse({ mode: 'change', a: '0.0', b: '5' }))).toBe('tools.notZero');
    expect(schema.safeParse({ mode: 'of', a: '0', b: '0' }).success).toBe(true);
  });
  it('checks electricity slabs', () => {
    const bill = (units: string, ...limits: string[]) =>
      electricitySchema.safeParse({ units, slabs: limits.map((upTo) => ({ upTo, rate: '1' })), fixed: '', tax: '', other: '' });
    expect(bill('250', '100', '').success).toBe(true);
    expect(message(bill('50', '', ''))).toBe('tools.slabNeedsLimit');
    expect(message(bill('50', '100', '90'))).toBe('tools.slabOrder');
    expect(message(bill('150', '100'))).toBe('tools.slabShort');
    expect(bill('50').success).toBe(false);
  });
  it('checks unit conversions', () => {
    expect(message(unitSchema.safeParse({ group: 'temperature', value: '-300', from: 'c', to: 'k' }))).toBe('tools.belowZeroKelvin');
    expect(message(unitSchema.safeParse({ group: 'weight', value: '-1', from: 'kg', to: 'g' }))).toBe('tools.negative');
    expect(unitSchema.safeParse({ group: 'weight', value: '1', from: 'm', to: 'g' }).success).toBe(false);
  });
});

describe('simple calculator wiring', () => {
  const samples = {
    age: { birth: '2000-01-01', on: '2026-01-01' },
    emi: { principal: '1,00,000', rate: '12', tenure: '1', tenureUnit: 'years' },
    gst: { amount: '1000', rate: '18', mode: 'exclusive' },
    percentage: { mode: 'of', a: '10', b: '200' },
    discount: { price: '200', percent: '25' },
    'date-difference': { first: '2026-01-01', second: '2026-01-11', includeEnd: 'no' },
  };
  const first = { age: 26, emi: 8884.88, gst: 1000, percentage: 20, discount: 50, 'date-difference': 10 };

  it.each(Object.keys(samples) as (keyof typeof samples)[])('%s validates and computes', (id) => {
    const calculator = SIMPLE_CALCULATORS[id];
    expect(calculator.schema.safeParse(samples[id]).success).toBe(true);
    expect(calculator.compute(samples[id])[0]?.value).toBe(first[id]);
    expect(calculator.schema.safeParse(calculator.defaults()).success).toBe(false);
  });
});

describe('directory and sharing', () => {
  it('lists eight tools and searches both languages', () => {
    expect(TOOL_IDS.length).toBe(8);
    expect(filterTools('').length).toBe(8);
    expect(filterTools('बिजली').map((t) => t.id)).toEqual(['electricity']);
    expect(filterTools('LOAN').map((t) => t.id)).toEqual(['emi']);
    expect(filterTools('zzz')).toEqual([]);
  });
  it('builds shareable text', () => expect(resultText('GST', [['Tax', '₹18']], '')).toBe('GST\nTax: ₹18'));
});
