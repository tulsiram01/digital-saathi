/** Rounds half away from zero, ignoring binary noise (1.005 → 1.01, not 1). */
export function roundTo(value: number, places = 2): number {
  const factor = 10 ** places;
  return (Math.sign(value) * Math.round(Number((Math.abs(value) * factor).toPrecision(15)))) / factor || 0;
}

/** Accepts Devanagari digits and comma grouping (1,00,000 or 100,000). Returns null for anything else. */
export function parseNumber(input: string): number | null {
  const text = input.trim().replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x0966));
  const grouped = /^-?(\d{1,2}(,\d{2})*,\d{3}|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(text);
  const plain = grouped ? text.replace(/,/g, '') : text;
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(plain)) return null;
  const value = Number(plain);
  return Number.isFinite(value) ? value : null;
}

/** For values already validated by a schema. */
export const num = (input: string | undefined) => parseNumber(input ?? '') ?? Number.NaN;
