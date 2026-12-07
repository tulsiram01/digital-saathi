import { describe, expect, it } from 'vitest';
import { moveActive, searchPages, searchSchema, toHit } from './logic';

const row = { id: 'x', slug: null, title_en: 'A', title_hi: 'अ' };

describe('search logic', () => {
  it('validates the term', () => {
    expect(searchSchema.safeParse(' a ').success).toBe(false);
    expect(searchSchema.safeParse('x'.repeat(81)).success).toBe(false);
    expect(searchSchema.safeParse('पैसा').success).toBe(true);
  });
  it('finds built-in pages in both languages', () => {
    expect(searchPages('LOAN').map((hit) => hit.to)).toEqual(['/tools/emi']);
    expect(searchPages('पुलिस').map((hit) => hit.to)).toEqual(['/emergency']);
    expect(searchPages('z')).toEqual([]);
  });
  it('links database rows and drops unusable ones', () => {
    expect(toHit({ ...row, kind: 'service' })?.to).toBe('/services/x');
    expect(toHit({ ...row, kind: 'article', slug: 'a-b' })?.to).toBe('/articles/a-b');
    expect(toHit({ ...row, kind: 'article' })).toBeNull();
    expect(toHit({ ...row, kind: 'other' })).toBeNull();
  });
  it('wraps through suggestions and back to the field', () => {
    expect(moveActive(-1, 'ArrowDown', 3)).toBe(0);
    expect(moveActive(2, 'ArrowDown', 3)).toBe(-1);
    expect(moveActive(-1, 'ArrowUp', 3)).toBe(2);
    expect(moveActive(-1, 'ArrowDown', 0)).toBe(-1);
  });
});
