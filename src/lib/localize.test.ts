import { describe, expect, it } from 'vitest';
import { isUuid, localized } from './localize';

const row = { name_en: 'Health', name_hi: 'स्वास्थ्य' };

describe('localized', () => {
  it('picks the active language', () => {
    expect(localized(row, 'name', 'hi')).toBe('स्वास्थ्य');
    expect(localized(row, 'name', 'en')).toBe('Health');
  });
  it('falls back rather than showing nothing', () => expect(localized({ name_en: 'Only' }, 'name', 'hi')).toBe('Only'));
  it('validates ids', () => {
    expect(isUuid('10000000-0000-0000-0000-00000000000a')).toBe(true);
    expect(isUuid('1 or 1=1')).toBe(false);
  });
});
