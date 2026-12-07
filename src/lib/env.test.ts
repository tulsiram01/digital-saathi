import { describe, expect, it } from 'vitest';
import { isSecretKey, readSupabaseConfig } from './env';

const jwt = (role: string) => `x.${btoa(JSON.stringify({ role }))}.y`;

describe('Supabase configuration', () => {
  it('is null when incomplete', () => {
    expect(readSupabaseConfig(undefined, 'k')).toBeNull();
    expect(readSupabaseConfig('https://a.supabase.co', '  ')).toBeNull();
  });
  it('accepts public keys', () => {
    expect(isSecretKey('sb_publishable_abc')).toBe(false);
    expect(isSecretKey(jwt('anon'))).toBe(false);
  });
  it('rejects secret and service-role keys', () => {
    expect(() => readSupabaseConfig('https://a.supabase.co', 'sb_secret_abc')).toThrow();
    expect(() => readSupabaseConfig('https://a.supabase.co', jwt('service_role'))).toThrow();
  });
});
