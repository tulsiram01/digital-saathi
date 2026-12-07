import { describe, expect, it } from 'vitest';
import { authLinkErrorKey } from './linkError';

describe('authLinkErrorKey', () => {
  it('is null for a normal URL', () => expect(authLinkErrorKey('?from=%2Fprofile', '')).toBeNull());
  it('detects an expired link in the fragment', () => {
    expect(authLinkErrorKey('', '#error=access_denied&error_code=otp_expired')).toBe('auth.linkExpired');
  });
  it('never echoes text from the URL', () => {
    expect(authLinkErrorKey('?error=x&error_description=Call+this+number', '')).toBe('auth.linkFailed');
  });
});
