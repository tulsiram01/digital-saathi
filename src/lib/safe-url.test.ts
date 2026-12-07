import { describe, expect, it } from 'vitest';
import { safeExternalUrl } from './safe-url';
describe('external URL boundary', () => {
  it.each(['javascript:alert(1)', 'data:text/html,x', '//example.org', 'http://example.org', 'https://trusted.org@evil.org', 'https://example.org/\n'])('rejects %s', value => expect(safeExternalUrl(value)).toBe(false));
  it('allows HTTPS', () => expect(safeExternalUrl('https://example.org/path')).toBe(true));
});
