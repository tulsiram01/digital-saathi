/** Picks the Hindi or English column of a bilingual row, falling back to the other if empty. */
export function localized<F extends string>(
  row: Partial<Record<`${F}_en` | `${F}_hi`, string | null>>,
  field: F,
  language: string,
): string {
  const [first, second] = language === 'hi' ? (['hi', 'en'] as const) : (['en', 'hi'] as const);
  return row[`${field}_${first}`] || row[`${field}_${second}`] || '';
}

export const formatDate = (value: string, language: string) =>
  new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium' }).format(new Date(value));

export const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
