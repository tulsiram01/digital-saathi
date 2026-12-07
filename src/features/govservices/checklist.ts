import type { ChecklistItem } from './logic';

export const localizedItem = (item: ChecklistItem, language: string): string =>
  (language === 'hi' ? item.hi || item.en : item.en || item.hi);
