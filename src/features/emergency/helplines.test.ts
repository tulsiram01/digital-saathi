import { describe, expect, it } from 'vitest';
import { HELPLINES, telHref } from './helplines';

describe('helplines', () => {
  it('builds dialable links', () => expect(telHref('+91 11-2345 6789')).toBe('tel:+911123456789'));
  it('cites a government source for every number', () => {
    for (const item of Object.values(HELPLINES)) expect(new URL(item.sourceUrl).hostname.endsWith('.gov.in')).toBe(true);
  });
});
