import { z } from 'zod';
import { TOOL_CATALOG } from '@/features/tools/catalog';

export const searchSchema = z.string().trim().min(2, 'search.tooShort').max(80, 'search.tooLong');

export type SearchHit = { key: string; to: string; title_en: string; title_hi: string; kind: 'category' | 'service' | 'article' | 'page' };

type PageEntry = { to: string; title_en: string; title_hi: string; words: string };

/** Pages built into the app, searchable even when the database is unavailable. */
export const PAGES: PageEntry[] = [
  ...TOOL_CATALOG,
  { to: '/emergency', title_en: 'Emergency help', title_hi: 'आपातकालीन सहायता', words: 'police ambulance fire 112 पुलिस एम्बुलेंस आग मदद' },
  { to: '/digital-safety', title_en: 'Digital safety', title_hi: 'डिजिटल सुरक्षा', words: 'fraud scam otp upi cyber 1930 धोखाधड़ी साइबर ठगी' },
  { to: '/contact', title_en: 'Contact and feedback', title_hi: 'संपर्क और सुझाव', words: 'complaint help शिकायत' },
];

export function searchPages(term: string): SearchHit[] {
  const needle = term.trim().toLowerCase();
  if (needle.length < 2) return [];
  return PAGES.filter((page) => `${page.title_en} ${page.title_hi} ${page.words}`.toLowerCase().includes(needle)).map(
    ({ to, title_en, title_hi }) => ({ key: to, to, title_en, title_hi, kind: 'page' as const }),
  );
}

type Row = { kind: string; id: string; slug: string | null; title_en: string; title_hi: string };

export function toHit(row: Row): SearchHit | null {
  const base = { key: `${row.kind}-${row.id}`, title_en: row.title_en, title_hi: row.title_hi };
  if (row.kind === 'service') return { ...base, kind: 'service', to: `/services/${row.id}` };
  if (row.kind === 'category' && row.slug) return { ...base, kind: 'category', to: `/services?category=${row.slug}` };
  if (row.kind === 'article' && row.slug) return { ...base, kind: 'article', to: `/articles/${row.slug}` };
  return null;
}

/** Arrow-key movement through suggestions. -1 means focus is in the text field. */
export function moveActive(current: number, key: 'ArrowDown' | 'ArrowUp', count: number): number {
  if (count === 0) return -1;
  if (key === 'ArrowDown') return current >= count - 1 ? -1 : current + 1;
  return current <= -1 ? count - 1 : current - 1;
}
