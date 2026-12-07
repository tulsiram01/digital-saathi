export type Theme = 'light' | 'dark';
/** public/theme-init.js reads the same key before the first paint. */
export const THEME_STORAGE_KEY = 'digital-saathi.theme';

export function resolveTheme(saved: string | null, prefersDark: boolean): Theme {
  if (saved === 'light' || saved === 'dark') return saved;
  return prefersDark ? 'dark' : 'light';
}
