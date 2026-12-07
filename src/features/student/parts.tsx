import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { Subject } from './api';
import { COLOR_HEX } from './colors';
import { groupByDate, monthGrid, shiftMonth, WEEKDAYS } from './logic';

export function SubjectBadge({ subject }: { subject: Pick<Subject, 'name' | 'color'> | undefined }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted">
      <span aria-hidden="true" className="size-3 shrink-0 rounded-full border border-border" style={{ backgroundColor: subject ? COLOR_HEX[subject.color] : 'transparent' }} />
      {subject ? subject.name : t('student.noSubject')}
    </span>
  );
}

export function DeleteButton({ name, onConfirm, busy }: { name: string; onConfirm: () => Promise<boolean>; busy: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title={t('student.delete')}
      description={t('student.confirmDelete', { name })}
      trigger={<Button variant="outline" aria-label={t('student.deleteNamed', { name })}><Trash2 aria-hidden="true" className="size-4" /><span className="sr-only sm:not-sr-only">{t('student.delete')}</span></Button>}
    >
      <Button variant="outline" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
      <Button disabled={busy} onClick={() => void onConfirm().then((ok) => { if (ok) setOpen(false); })}>{t('student.delete')}</Button>
    </Modal>
  );
}

export function ViewToggle<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg border border-border p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn('min-h-10 rounded-md px-4 text-sm font-medium', o.value === value ? 'bg-teal text-card' : 'text-fg hover:bg-surface')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export type CalendarItem = { id: string; date: string; label: string; tone: 'task' | 'exam' | 'overdue' | 'done'; node: ReactNode };

const dot: Record<CalendarItem['tone'], string> = { task: 'bg-teal', exam: 'bg-amber-600', overdue: 'bg-danger', done: 'bg-muted' };

/** Month view. Days with items show dots and a count; choosing a day lists its items underneath. */
export function CalendarView({ items, today }: { items: CalendarItem[]; today: string }) {
  const { t, i18n } = useTranslation();
  const [cursor, setCursor] = useState(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) }));
  const [selected, setSelected] = useState(today);
  const byDate = groupByDate(items, (i) => i.date);
  const weeks = monthGrid(cursor.year, cursor.month);
  const locale = i18n.language === 'hi' ? 'hi-IN' : 'en-IN';
  const title = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(cursor.year, cursor.month - 1, 1)));
  const weekdayName = (n: number) => new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 4 + n)));
  const dayLabel = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
  const chosen = byDate.get(selected) ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" aria-label={t('student.prevMonth')} onClick={() => setCursor((c) => shiftMonth(c.year, c.month, -1))}><ChevronLeft aria-hidden="true" className="size-4" /></Button>
        <h2 className="text-lg font-semibold" aria-live="polite">{title}</h2>
        <Button variant="outline" aria-label={t('student.nextMonth')} onClick={() => setCursor((c) => shiftMonth(c.year, c.month, 1))}><ChevronRight aria-hidden="true" className="size-4" /></Button>
      </div>
      <div role="grid" aria-label={title} className="grid grid-cols-7 gap-1">
        <div role="row" className="contents">
          {WEEKDAYS.map((d) => <div key={d} role="columnheader" className="pb-1 text-center text-xs font-medium text-muted">{weekdayName(d)}</div>)}
        </div>
        {weeks.map((week) => (
          <div role="row" className="contents" key={week[0]?.date}>
            {week.map((day) => {
              const list = byDate.get(day.date) ?? [];
              const isSelected = day.date === selected;
              return (
                <div role="gridcell" key={day.date}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-current={day.date === today ? 'date' : undefined}
                    aria-label={t('student.dayWithItems', { date: dayLabel(day.date), count: list.length })}
                    onClick={() => setSelected(day.date)}
                    className={cn(
                      'flex min-h-14 w-full flex-col items-center gap-1 rounded-lg border p-1 text-sm',
                      day.inMonth ? 'bg-card text-fg' : 'bg-surface text-muted',
                      isSelected ? 'border-teal ring-2 ring-teal' : 'border-border',
                      day.date === today && 'font-bold',
                    )}
                  >
                    <span>{Number(day.date.slice(8))}</span>
                    {list.length > 0 && (
                      <span className="flex items-center gap-0.5" aria-hidden="true">
                        {list.slice(0, 3).map((i) => <span key={i.id} className={cn('size-1.5 rounded-full', dot[i.tone])} />)}
                        {list.length > 3 && <span className="text-[10px] leading-none">+</span>}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <section aria-live="polite" className="space-y-2">
        <h3 className="font-semibold">{dayLabel(selected)}</h3>
        {chosen.length === 0 ? <p className="text-sm text-muted">{t('student.nothingThisDay')}</p> : <ul className="space-y-2">{chosen.map((i) => <li key={i.id}>{i.node}</li>)}</ul>}
      </section>
    </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const subjectName = (subjects: Subject[], id: string | null) => subjects.find((s) => s.id === id);
