export const LANGUAGES = ['hi', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
export const LANGUAGE_STORAGE_KEY = 'digital-saathi.language';

export const isLanguage = (value: unknown): value is Language => value === 'hi' || value === 'en';

/** Saved choice first, then the browser's first supported language, then Hindi. */
export function pickLanguage(saved: string | null, browser: readonly string[]): Language {
  if (isLanguage(saved)) return saved;
  for (const tag of browser) {
    const base = tag.split('-')[0]?.toLowerCase();
    if (isLanguage(base)) return base;
  }
  return 'hi';
}
