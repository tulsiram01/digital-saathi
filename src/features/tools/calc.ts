import { roundTo } from './numbers';

/** Reducing-balance EMI. expm1/log1p keep precision when the rate is very small. */
export function emi(principal: number, annualRate: number, months: number) {
  const r = annualRate / 1200;
  const exact = r === 0 ? principal / months : (principal * r) / -Math.expm1(-months * Math.log1p(r));
  return {
    monthly: roundTo(exact),
    total: roundTo(exact * months),
    interest: roundTo(exact * months - principal),
  };
}

/** Parts are derived from rounded figures so that net + tax always equals gross. */
export function gst(amount: number, rate: number, mode: 'exclusive' | 'inclusive') {
  const net = roundTo(mode === 'exclusive' ? amount : amount / (1 + rate / 100));
  const gross = roundTo(mode === 'exclusive' ? amount * (1 + rate / 100) : amount);
  return { net, tax: roundTo(gross - net), gross };
}

export const percentOf = (percent: number, of: number) => roundTo((percent / 100) * of, 4);
export const whatPercent = (part: number, whole: number) => roundTo((part / whole) * 100, 4);
export const percentChange = (from: number, to: number) => roundTo(((to - from) / Math.abs(from)) * 100, 4);

export function discount(price: number, percent: number) {
  const original = roundTo(price);
  const saved = roundTo((price * percent) / 100);
  return { saved, payable: roundTo(original - saved) };
}

const DAY = 86_400_000;
const utc = (date: string) => new Date(`${date}T00:00:00Z`);

/** Adds calendar months, clamping to the month's last day (31 Jan + 1 month = end of February). */
function addMonths(date: Date, months: number): Date {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return target;
}

function calendarSpan(from: Date, to: Date) {
  let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();
  if (addMonths(from, months) > to) months -= 1;
  const days = Math.round((to.getTime() - addMonths(from, months).getTime()) / DAY);
  return { years: Math.floor(months / 12), months: months % 12, days };
}

/** Dates are YYYY-MM-DD. Returns null when the birth date is after the other date. */
export function age(birth: string, on: string) {
  const from = utc(birth);
  const to = utc(on);
  if (!(from <= to)) return null;
  return { ...calendarSpan(from, to), totalDays: Math.round((to.getTime() - from.getTime()) / DAY) };
}

/** Order does not matter. With includeEnd, both the first and last day are counted. */
export function dateDifference(first: string, second: string, includeEnd: boolean) {
  const [a, b] = first <= second ? [first, second] : [second, first];
  const from = utc(a);
  const to = new Date(utc(b).getTime() + (includeEnd ? DAY : 0));
  const totalDays = Math.round((to.getTime() - from.getTime()) / DAY);
  return { ...calendarSpan(from, to), totalDays, weeks: Math.floor(totalDays / 7), remainingDays: totalDays % 7 };
}

export type Slab = { upTo: number | null; rate: number };

/**
 * Progressive (telescopic) slabs: each rate applies only to the units inside its slab.
 * `upTo` is the cumulative unit limit; null means "all remaining units".
 * Returns null when the slabs do not cover all the units. No rates are built in.
 */
export function electricityBill(units: number, slabs: Slab[], fixed: number, taxPercent: number, other: number) {
  let previous = 0;
  let energy = 0;
  const parts: { units: number; rate: number; amount: number }[] = [];
  for (const slab of slabs) {
    const limit = slab.upTo ?? Number.POSITIVE_INFINITY;
    const inSlab = roundTo(Math.max(0, Math.min(units, limit) - previous), 4);
    if (inSlab > 0) {
      parts.push({ units: inSlab, rate: slab.rate, amount: roundTo(inSlab * slab.rate) });
      energy += inSlab * slab.rate;
    }
    previous = limit;
  }
  if (units > previous) return null;
  const energyCharge = roundTo(energy);
  const fixedCharge = roundTo(fixed);
  const tax = roundTo(((energyCharge + fixedCharge) * taxPercent) / 100);
  const otherCharge = roundTo(other);
  return { parts, energyCharge, fixedCharge, tax, otherCharge, total: roundTo(energyCharge + fixedCharge + tax + otherCharge) };
}
