import { describe, expect, it } from 'vitest';
import { authErrorKey } from './errors';
import { safeRedirect } from './redirect';
import { signInSchema, signUpSchema } from './schemas';

describe('auth schemas', () => {
  const valid = { fullName: 'Asha', email: 'asha@example.com', password: 'secret123' };
  it('accepts valid sign-up data', () => expect(signUpSchema.safeParse(valid).success).toBe(true));
  it.each([
    { fullName: ' ' }, { email: 'nope' }, { password: 'short1' }, { password: 'onlyletters' }, { password: '12345678' },
  ])('rejects %o', (change) => expect(signUpSchema.safeParse({ ...valid, ...change }).success).toBe(false));
  it('requires a password to sign in', () => {
    expect(signInSchema.safeParse({ email: valid.email, password: '' }).success).toBe(false);
  });
});

describe('safeRedirect', () => {
  it('keeps internal paths', () => expect(safeRedirect('/profile')).toBe('/profile'));
  it.each([null, 'https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example'])(
    'rejects %s', (value) => expect(safeRedirect(value)).toBe('/profile'),
  );
});

describe('authErrorKey', () => {
  it('maps known codes', () => expect(authErrorKey({ code: 'invalid_credentials' })).toBe('auth.errors.invalidCredentials'));
  it('hides unknown errors', () => {
    expect(authErrorKey(new Error('db detail'))).toBe('auth.errors.generic');
    expect(authErrorKey({ code: 'toString' })).toBe('auth.errors.generic');
  });
});
