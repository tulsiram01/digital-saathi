import { describe, expect, it } from 'vitest';
import { canEdit, cleanTerm, isOfficialUrl, parseDocuments, serviceErrorKey, workflowActions } from './logic';

describe('isOfficialUrl', () => {
  it.each([
    'https://uidai.gov.in/',
    'https://services.india.gov.in/path?x=1#a',
    'https://example.nic.in:8443/a',
    'HTTPS://PASSPORTINDIA.GOV.IN',
  ])('accepts %s', (url) => expect(isOfficialUrl(url)).toBe(true));

  it.each([
    'http://uidai.gov.in/',
    'https://uidai.gov.in@evil.test/',
    'https://gov.in.evil.test/',
    'https://evilgov.in/',
    'https://example.com/',
    'https://a.gov.in/a b',
    'javascript:alert(1)',
    '',
    null,
    undefined,
  ])('rejects %s', (url) => expect(isOfficialUrl(url)).toBe(false));

  it('rejects very long links', () => {
    expect(isOfficialUrl(`https://a.gov.in/${'x'.repeat(500)}`)).toBe(false);
  });
});

describe('parseDocuments', () => {
  it('keeps well-formed items and skips the rest', () => {
    const value = [{ en: 'Photo ID', hi: 'पहचान पत्र' }, 'text', null, { en: 'x' }, { en: ' ', hi: ' ' }, [1], { en: 1, hi: 'ab' }];
    expect(parseDocuments(value)).toEqual([{ en: 'Photo ID', hi: 'पहचान पत्र' }]);
  });
  it('returns an empty list for anything that is not an array', () => {
    expect(parseDocuments(null)).toEqual([]);
    expect(parseDocuments({ en: 'x', hi: 'y' })).toEqual([]);
    expect(parseDocuments(undefined)).toEqual([]);
  });
});

describe('workflowActions', () => {
  const keys = (status: Parameters<typeof workflowActions>[0], admin: boolean) => workflowActions(status, admin).map((a) => a.key);
  it('lets moderators submit and withdraw only', () => {
    expect(keys('draft', false)).toEqual(['submit']);
    expect(keys('in_review', false)).toEqual(['withdraw']);
    expect(keys('approved', false)).toEqual([]);
    expect(keys('published', false)).toEqual([]);
    expect(keys('archived', false)).toEqual([]);
  });
  it('lets admins approve, publish, unpublish, archive and restore', () => {
    expect(keys('draft', true)).toEqual(['submit', 'archive']);
    expect(keys('in_review', true)).toEqual(['approve', 'withdraw', 'archive']);
    expect(keys('approved', true)).toEqual(['publish', 'sendBack']);
    expect(keys('published', true)).toEqual(['unpublish', 'archive']);
    expect(keys('archived', true)).toEqual(['restore']);
  });
  it('never offers a jump from review straight to published', () => {
    expect(workflowActions('in_review', true).some((a) => a.to === 'published')).toBe(false);
  });
});

describe('canEdit', () => {
  it('follows the database policy', () => {
    expect(canEdit('draft', false)).toBe(true);
    expect(canEdit('in_review', false)).toBe(true);
    expect(canEdit('published', false)).toBe(false);
    expect(canEdit('published', true)).toBe(true);
    expect(canEdit('archived', true)).toBe(false);
  });
});

describe('serviceErrorKey', () => {
  it('maps database errors to messages', () => {
    expect(serviceErrorKey({ message: 'incomplete', code: '23514' })).toBe('adminServices.errors.incomplete');
    expect(serviceErrorKey({ message: 'transition_not_allowed', code: '55000' })).toBe('adminServices.errors.notAllowed');
    expect(serviceErrorKey({ message: 'archived_read_only', code: '55000' })).toBe('adminServices.errors.archived');
    expect(serviceErrorKey({ message: 'forbidden', code: '42501' })).toBe('admin.forbidden');
    expect(serviceErrorKey({ message: 'violates check constraint', code: '23514' })).toBe('adminServices.errors.invalid');
    expect(serviceErrorKey(new Error('network'))).toBe('auth.errors.generic');
    expect(serviceErrorKey(null)).toBe('auth.errors.generic');
  });
});

describe('cleanTerm', () => {
  it('trims and limits to 80 characters', () => {
    expect(cleanTerm('  passport  ')).toBe('passport');
    expect(cleanTerm('a'.repeat(120))).toHaveLength(80);
  });
});
