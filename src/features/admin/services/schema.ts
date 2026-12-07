import { z } from 'zod';
import type { Service } from '@/features/content/api';
import { isOfficialUrl, parseDocuments } from '@/features/govservices/logic';

const name = z.string().trim().min(2, 'validation.required').max(160, 'adminServices.validation.tooLong');
const longText = z.string().trim().max(4000, 'adminServices.validation.tooLong');
const optionalLink = z.string().trim().refine((value) => value === '' || isOfficialUrl(value), 'adminServices.validation.officialUrl');
const documentText = z.string().trim().min(2, 'validation.required').max(200, 'adminServices.validation.tooLong');

export const serviceSchema = z.object({
  category_id: z.string().uuid('validation.required'),
  name_en: name,
  name_hi: name,
  description_en: longText,
  description_hi: longText,
  official_url: optionalLink,
  source_url: optionalLink,
  source_name: z.string().trim().max(160, 'adminServices.validation.tooLong').refine((v) => v === '' || v.length >= 2, 'validation.required'),
  eligibility_en: longText,
  eligibility_hi: longText,
  application_en: longText,
  application_hi: longText,
  required_documents: z.array(z.object({ en: documentText, hi: documentText })).max(30, 'adminServices.validation.tooManyDocs'),
});

export type ServiceFormValues = z.infer<typeof serviceSchema>;

export const emptyValues = (categoryId = ''): ServiceFormValues => ({
  category_id: categoryId,
  name_en: '', name_hi: '', description_en: '', description_hi: '',
  official_url: '', source_url: '', source_name: '',
  eligibility_en: '', eligibility_hi: '', application_en: '', application_hi: '',
  required_documents: [],
});

/** Database row -> form values (nulls become empty strings, which inputs need). */
export function toFormValues(service: Service): ServiceFormValues {
  return {
    category_id: service.category_id,
    name_en: service.name_en, name_hi: service.name_hi,
    description_en: service.description_en ?? '', description_hi: service.description_hi ?? '',
    official_url: service.official_url ?? '', source_url: service.source_url ?? '', source_name: service.source_name ?? '',
    eligibility_en: service.eligibility_en ?? '', eligibility_hi: service.eligibility_hi ?? '',
    application_en: service.application_en ?? '', application_hi: service.application_hi ?? '',
    required_documents: parseDocuments(service.required_documents),
  };
}

const blank = (value: string): string | null => (value === '' ? null : value);

/** Form values -> database columns. Empty optional text is stored as null, never as an empty string. */
export function toPayload(values: ServiceFormValues) {
  return {
    category_id: values.category_id,
    name_en: values.name_en, name_hi: values.name_hi,
    description_en: blank(values.description_en), description_hi: blank(values.description_hi),
    official_url: blank(values.official_url), source_url: blank(values.source_url), source_name: blank(values.source_name),
    eligibility_en: blank(values.eligibility_en), eligibility_hi: blank(values.eligibility_hi),
    application_en: blank(values.application_en), application_hi: blank(values.application_hi),
    required_documents: values.required_documents,
  };
}
