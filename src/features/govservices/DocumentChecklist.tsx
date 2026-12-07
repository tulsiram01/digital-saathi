import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { localizedItem } from './checklist';
import type { ChecklistItem } from './logic';

const key = (serviceId: string) => `ds:checklist:${serviceId}`;

function readTicks(serviceId: string): number[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key(serviceId)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((n): n is number => Number.isInteger(n)) : [];
  } catch {
    return [];
  }
}

/** A personal tick-list. Ticks stay in this browser only; nothing is sent anywhere. */
export function DocumentChecklist({ serviceId, items }: { serviceId: string; items: ChecklistItem[] }) {
  const { t, i18n } = useTranslation();
  const groupId = useId();
  const [ticked, setTicked] = useState<number[]>(() => readTicks(serviceId));
  useEffect(() => setTicked(readTicks(serviceId)), [serviceId]);

  const toggle = (index: number) => {
    const next = ticked.includes(index) ? ticked.filter((n) => n !== index) : [...ticked, index];
    setTicked(next);
    try {
      localStorage.setItem(key(serviceId), JSON.stringify(next));
    } catch {
      // Storage can be blocked; the ticks then last until the page is closed.
    }
  };
  const done = items.filter((_, i) => ticked.includes(i)).length;

  return (
    <div className="space-y-3">
      <p id={`${groupId}-hint`} className="text-sm text-muted">{t('gov.checklistHint')}</p>
      <ul aria-describedby={`${groupId}-hint`} className="space-y-1">
        {items.map((item, index) => (
          <li key={index}>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
              <input
                type="checkbox"
                className="mt-0.5 size-5 shrink-0 accent-teal"
                checked={ticked.includes(index)}
                onChange={() => toggle(index)}
              />
              <span className="break-words">{localizedItem(item, i18n.language)}</span>
            </label>
          </li>
        ))}
      </ul>
      <p role="status" className="text-sm font-medium">{t('gov.checklistDone', { done, total: items.length })}</p>
    </div>
  );
}
