import { describe, expect, it } from 'vitest';
import { profileSchema, toFormValues, toProfileWrite } from './schema';

const valid = { fullName: 'Asha', phone: '', preferredLanguage: 'hi' as const, state: '', district: '' };

describe('profile schema', () => {
  it('allows empty optional fields and stores them as null', () => {
    expect(toProfileWrite(profileSchema.parse(valid))).toEqual({
      full_name: 'Asha', phone: null, preferred_language: 'hi', state: null, district: null,
    });
  });
  it.each(['12345', '5876543210', '98765432100'])('rejects phone %s', (phone) => {
    expect(profileSchema.safeParse({ ...valid, phone }).success).toBe(false);
  });
  it('builds blank form values for a missing profile', () => {
    expect(toFormValues(null, 'en')).toEqual({ ...valid, fullName: '', preferredLanguage: 'en' });
  });
});
