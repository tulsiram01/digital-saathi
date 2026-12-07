import { describe, expect, it } from 'vitest';
import { pickLanguage } from './language';

describe('pickLanguage', () => {
  it('prefers the saved choice', () => expect(pickLanguage('en', ['hi-IN'])).toBe('en'));
  it('uses the first supported browser language', () => expect(pickLanguage(null, ['ta-IN', 'en-GB'])).toBe('en'));
  it('defaults to Hindi', () => expect(pickLanguage('xx', ['fr'])).toBe('hi'));
});
