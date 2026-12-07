import { describe, expect, it } from 'vitest';
import { age, dateDifference, discount, electricityBill, emi, gst, percentChange, percentOf, whatPercent } from './calc';
import { parseNumber, roundTo } from './numbers';
import { convert } from './units';

describe('numbers', () => {
  it('rounds decimals correctly', () => {
    expect(roundTo(1.005)).toBe(1.01);
    expect(roundTo(10.075)).toBe(10.08);
    expect(roundTo(-2.345)).toBe(-2.35);
    expect(roundTo(-0.001)).toBe(0);
  });
  it('parses Indian and Western grouping and Devanagari digits', () => {
    expect(parseNumber('1,00,000')).toBe(100000);
    expect(parseNumber('100,000.50')).toBe(100000.5);
    expect(parseNumber('१२३')).toBe(123);
  });
  it('rejects ambiguous or hostile input', () => {
    for (const value of ['', ' ', 'abc', '12,5', '1,,000', '1e5', '0x10', 'Infinity', 'NaN', '9'.repeat(400)]) {
      expect(parseNumber(value)).toBeNull();
    }
  });
});

describe('EMI', () => {
  it('matches the standard formula', () => expect(emi(100000, 12, 12).monthly).toBe(8884.88));
  it('handles zero interest', () => expect(emi(1200, 0, 12)).toEqual({ monthly: 100, total: 1200, interest: 0 }));
  it('stays accurate at a tiny rate', () => expect(emi(1_000_000, 0.000001, 100).monthly).toBe(10000.0));
  it('stays finite at the limits', () => {
    expect(Number.isFinite(emi(1e10, 100, 600).total)).toBe(true);
    expect(emi(1, 100, 1).monthly).toBe(1.08);
  });
});

describe('GST', () => {
  it('handles exclusive prices', () => expect(gst(1000, 18, 'exclusive')).toEqual({ net: 1000, tax: 180, gross: 1180 }));
  it('handles inclusive prices', () => expect(gst(1180, 18, 'inclusive')).toEqual({ net: 1000, tax: 180, gross: 1180 }));
  it('keeps parts adding up after rounding', () => {
    const r = gst(100, 18, 'inclusive');
    expect(r).toEqual({ net: 84.75, tax: 15.25, gross: 100 });
  });
  it('allows a zero rate', () => expect(gst(50, 0, 'exclusive').tax).toBe(0));
});

describe('percentage and discount', () => {
  it('covers the three percentage questions', () => {
    expect(percentOf(15, 200)).toBe(30);
    expect(whatPercent(45, 60)).toBe(75);
    expect(percentChange(200, 150)).toBe(-25);
    expect(percentChange(-100, -50)).toBe(50);
  });
  it('computes discounts including the extremes', () => {
    expect(discount(999, 15)).toEqual({ saved: 149.85, payable: 849.15 });
    expect(discount(500, 0).payable).toBe(500);
    expect(discount(500, 100).payable).toBe(0);
  });
});

describe('dates', () => {
  it('computes age across month ends and leap years', () => {
    expect(age('2000-01-15', '2026-11-29')).toEqual({ years: 26, months: 10, days: 14, totalDays: 9815 });
    expect(age('2026-01-31', '2026-03-01')).toEqual({ years: 0, months: 1, days: 1, totalDays: 29 });
    expect(age('2024-02-29', '2025-02-28')).toEqual({ years: 1, months: 0, days: 0, totalDays: 365 });
    expect(age('2027-01-01', '2026-01-01')).toBeNull();
  });
  it('computes differences in either order', () => {
    const expected = { years: 0, months: 1, days: 0, totalDays: 31, weeks: 4, remainingDays: 3 };
    expect(dateDifference('2026-01-01', '2026-02-01', false)).toEqual(expected);
    expect(dateDifference('2026-02-01', '2026-01-01', false)).toEqual(expected);
  });
  it('can count both ends', () => {
    expect(dateDifference('2026-01-01', '2026-01-01', false).totalDays).toBe(0);
    expect(dateDifference('2026-01-01', '2026-01-01', true).totalDays).toBe(1);
    expect(dateDifference('2024-01-01', '2024-12-31', true).totalDays).toBe(366);
  });
});

describe('electricity', () => {
  // Round made-up numbers to test the arithmetic. These are not a real tariff.
  const slabs = [{ upTo: 100, rate: 2 }, { upTo: 200, rate: 3 }, { upTo: null, rate: 5 }];
  it('charges each slab only for its own units', () => {
    const r = electricityBill(250, slabs, 50, 10, 5)!;
    expect(r.parts.map((p) => p.amount)).toEqual([200, 300, 250]);
    expect([r.energyCharge, r.fixedCharge, r.tax, r.otherCharge, r.total]).toEqual([750, 50, 80, 5, 885]);
  });
  it('handles slab boundaries, zero use and decimals', () => {
    expect(electricityBill(100, slabs, 0, 0, 0)!.total).toBe(200);
    expect(electricityBill(0, slabs, 75, 0, 0)!.total).toBe(75);
    expect(electricityBill(100.5, slabs, 0, 0, 0)!.total).toBe(201.5);
  });
  it('refuses slabs that do not cover the units', () => expect(electricityBill(150, [{ upTo: 100, rate: 2 }], 0, 0, 0)).toBeNull());
});

describe('unit conversion', () => {
  it('uses exact factors', () => {
    expect(convert('length', 1, 'in', 'cm')).toBe(2.54);
    expect(convert('length', 1, 'mi', 'km')).toBe(1.609344);
    expect(convert('weight', 1, 'quintal', 'kg')).toBe(100);
    expect(convert('area', 1, 'hectare', 'sqm')).toBe(10000);
    expect(convert('volume', 1, 'cum', 'l')).toBe(1000);
  });
  it('converts temperatures', () => {
    expect(convert('temperature', 100, 'c', 'f')).toBe(212);
    expect(convert('temperature', -40, 'f', 'c')).toBe(-40);
    expect(convert('temperature', 0, 'k', 'c')).toBe(-273.15);
    expect(convert('temperature', -273.15, 'c', 'k')).toBe(0);
  });
  it('round-trips', () => expect(convert('weight', convert('weight', 7, 'lb', 'kg')!, 'kg', 'lb')).toBe(7));
  it('rejects impossible input', () => {
    expect(convert('temperature', -274, 'c', 'k')).toBeNull();
    expect(convert('length', -1, 'm', 'km')).toBeNull();
    expect(convert('length', 1, 'kg', 'm')).toBeNull();
  });
});
