import { z } from 'zod';
import type { ProfileRow, ProfileWrite } from '@/lib/database.types';
import type { Language } from '@/lib/language';

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'validation.name').max(80, 'validation.name'),
  phone: z.string().trim().regex(/^([6-9][0-9]{9})?$/, 'validation.phone'),
  preferredLanguage: z.enum(['hi', 'en']),
  state: z.string().trim().max(60, 'validation.tooLong'),
  district: z.string().trim().max(60, 'validation.tooLong'),
});

export type ProfileValues = z.infer<typeof profileSchema>;

export function toFormValues(row: ProfileRow | null, language: Language): ProfileValues {
  return {
    fullName: row?.full_name ?? '',
    phone: row?.phone ?? '',
    preferredLanguage: row?.preferred_language ?? language,
    state: row?.state ?? '',
    district: row?.district ?? '',
  };
}

export function toProfileWrite(values: ProfileValues): ProfileWrite {
  return {
    full_name: values.fullName,
    phone: values.phone || null,
    preferred_language: values.preferredLanguage,
    state: values.state || null,
    district: values.district || null,
  };
}
