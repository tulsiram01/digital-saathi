// Factors are the exact legal/SI definitions relative to the base unit of each group.
// Local land units such as bigha are left out on purpose: their size differs from region to region.
export const UNIT_GROUPS = {
  length: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 },
  weight: { mg: 0.000001, g: 0.001, kg: 1, quintal: 100, tonne: 1000, oz: 0.028349523125, lb: 0.45359237 },
  area: { sqm: 1, sqkm: 1_000_000, sqft: 0.09290304, sqyd: 0.83612736, acre: 4046.8564224, hectare: 10_000 },
  volume: { ml: 0.001, l: 1, cum: 1000, usgal: 3.785411784 },
  temperature: { c: 1, f: 1, k: 1 },
} as const;

export type UnitGroup = keyof typeof UNIT_GROUPS;
export const unitsOf = (group: UnitGroup): string[] => Object.keys(UNIT_GROUPS[group]);

const toKelvin: Record<string, (v: number) => number> = { c: (v) => v + 273.15, f: (v) => ((v - 32) * 5) / 9 + 273.15, k: (v) => v };
const fromKelvin: Record<string, (v: number) => number> = { c: (v) => v - 273.15, f: (v) => ((v - 273.15) * 9) / 5 + 32, k: (v) => v };

/** Returns null for unknown units, temperatures below absolute zero, or negative measures. */
export function convert(group: UnitGroup, value: number, from: string, to: string): number | null {
  if (!unitsOf(group).includes(from) || !unitsOf(group).includes(to) || !Number.isFinite(value)) return null;
  if (group === 'temperature') {
    const kelvin = toKelvin[from]!(value);
    if (kelvin < -1e-9) return null;
    return Number(fromKelvin[to]!(kelvin).toFixed(10)) || 0;
  }
  if (value < 0) return null;
  const factors: Record<string, number> = UNIT_GROUPS[group];
  return Number(((value * factors[from]!) / factors[to]!).toPrecision(12));
}
