import { describe, expect, it } from 'vitest';
import { resolveTheme } from './theme';

describe('resolveTheme', () => {
  it('prefers the saved choice', () => expect(resolveTheme('light', true)).toBe('light'));
  it('follows the system otherwise', () => {
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme('nonsense', false)).toBe('light');
  });
});
