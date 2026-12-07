import { describe, expect, it } from 'vitest';
import { emptyValues, serviceSchema, toPayload, type ServiceFormValues } from './schema';

const category = '11111111-1111-4111-8111-111111111111';
const valid = (): ServiceFormValues => ({
  ...emptyValues(category),
  name_en: 'Apply for something', name_hi: 'कुछ के लिए आवेदन',
  official_url: 'https://example.gov.in/apply', source_url: 'https://example.gov.in/rules', source_name: 'Test Ministry',
});

describe('serviceSchema', () => {
  it('accepts a complete service', () => expect(serviceSchema.safeParse(valid()).success).toBe(true));

  it('allows a draft without links, but not with a non-official link', () => {
    expect(serviceSchema.safeParse({ ...valid(), official_url: '', source_url: '', source_name: '' }).success).toBe(true);
    const result = serviceSchema.safeParse({ ...valid(), official_url: 'https://example.com' });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toBe('adminServices.validation.officialUrl');
  });

  it('requires both language names and a category', () => {
    expect(serviceSchema.safeParse({ ...valid(), name_hi: '' }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...valid(), name_en: ' ' }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...valid(), category_id: '' }).success).toBe(false);
  });

  it('requires both languages for each checklist item and caps the list', () => {
    expect(serviceSchema.safeParse({ ...valid(), required_documents: [{ en: 'Photo ID', hi: '' }] }).success).toBe(false);
    const many = Array.from({ length: 31 }, (_, i) => ({ en: `Item ${i}`, hi: `वस्तु ${i}` }));
    expect(serviceSchema.safeParse({ ...valid(), required_documents: many }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...valid(), required_documents: many.slice(0, 30) }).success).toBe(true);
  });

  it('rejects a one-character source name', () => {
    expect(serviceSchema.safeParse({ ...valid(), source_name: 'A' }).success).toBe(false);
  });
});

describe('toPayload', () => {
  it('stores empty optional text as null and keeps the checklist', () => {
    const payload = toPayload({ ...valid(), required_documents: [{ en: 'Photo ID', hi: 'पहचान पत्र' }] });
    expect(payload.description_en).toBeNull();
    expect(payload.eligibility_hi).toBeNull();
    expect(payload.name_en).toBe('Apply for something');
    expect(payload.required_documents).toEqual([{ en: 'Photo ID', hi: 'पहचान पत्र' }]);
  });
  it('never sends workflow columns', () => {
    const keys = Object.keys(toPayload(valid()));
    for (const forbidden of ['status', 'is_published', 'verified_at', 'approved_at', 'published_at']) {
      expect(keys.includes(forbidden)).toBe(false);
    }
  });
});
