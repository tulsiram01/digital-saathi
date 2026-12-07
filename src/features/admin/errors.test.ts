import { describe, expect, it } from 'vitest';
import { adminErrorKey } from './errors';

describe('adminErrorKey', () => {
  it('explains the last-admin rule', () => expect(adminErrorKey({ code: 'P0001', message: 'last_admin' })).toBe('admin.lastAdmin'));
  it('explains refusal', () => expect(adminErrorKey({ code: '42501' })).toBe('admin.forbidden'));
  it('hides other errors', () => expect(adminErrorKey(new Error('internal'))).toBe('auth.errors.generic'));
});
