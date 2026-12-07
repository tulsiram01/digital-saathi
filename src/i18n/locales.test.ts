import { describe, expect, it } from 'vitest';
import en from './locales/en.json';
import hi from './locales/hi.json';

function flatten(node: object, prefix = ''): [string, string][] {
  return Object.entries(node).flatMap(([key, value]): [string, string][] =>
    typeof value === 'string' ? [[prefix + key, value]] : flatten(value as object, `${prefix}${key}.`),
  );
}

describe('translations', () => {
  it('has the same keys in Hindi and English', () => {
    expect(flatten(hi).map(([k]) => k).sort()).toEqual(flatten(en).map(([k]) => k).sort());
  });
  it('has no empty strings', () => {
    expect([...flatten(en), ...flatten(hi)].filter(([, v]) => !v.trim())).toEqual([]);
  });
});
