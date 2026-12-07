import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormDialog } from '@/components/ui/form-dialog';
import { cn } from '@/lib/utils';
import { deleteSlot, saveSlot, type Slot, type Subject } from './api';
import { SelectField, TextField, AreaField } from './fields';
import { clashesWith, hhmm, isoWeekday, slotsForDay, WEEKDAYS } from './logic';
import { DeleteButton, SubjectBadge, subjectName, ViewToggle } from './parts';
import { slotSchema, type SlotForm } from './schemas';
import { useAction } from './useMutation';
import { useWorkspace } from './workspace';

function SlotDialog({ slot, day, subjects, open, onOpenChange }: { slot: Slot | null; day: number; subjects: Subject[]; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { run, busy } = useAction();
  const values = (): SlotForm => ({
    subject_id: slot?.subject_id ?? subjects[0]?.id ?? '', weekday: String(slot?.weekday ?? day), starts_at: hhmm(slot?.starts_at) || '09:00',
    ends_at: hhmm(slot?.ends_at) || '10:00', location: slot?.location ?? '', notes: slot?.notes ?? '',
  });
  const form = useForm<SlotForm>({ resolver: zodResolver(slotSchema), defaultValues: values() });
  useEffect(() => { if (open) form.reset(values()); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (v) => { if (await run(() => saveSlot(slot?.id ?? null, v), 'student.saved')) onOpenChange(false); });
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={t(slot ? 'student.timetable.edit' : 'student.timetable.add')}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <SelectField form={form} name="subject_id" label={t('student.subject')} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
        <SelectField form={form} name="weekday" label={t('student.timetable.day')} options={WEEKDAYS.map((d) => ({ value: String(d), label: t(`student.weekday.${d}`) }))} />
        <TextField form={form} name="starts_at" type="time" label={t('student.timetable.starts')} />
        <TextField form={form} name="ends_at" type="time" label={t('student.timetable.ends')} />
        <TextField form={form} name="location" label={t('student.timetable.location')} />
        <AreaField form={form} name="notes" label={t('student.timetable.notes')} rows={2} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('student.save')}</Button>
        </div>
      </form>
    </FormDialog>
  );
}

export function TimetablePage() {
  const { t } = useTranslation();
  const { slots, subjects, today } = useWorkspace();
  const { run, busy } = useAction();
  const todayDay = isoWeekday(today);
  const [view, setView] = useState<'day' | 'week'>('day');
  const [day, setDay] = useState(todayDay);
  const [dialog, setDialog] = useState<{ open: boolean; slot: Slot | null }>({ open: false, slot: null });

  const entry = (s: Slot) => {
    const clashes = clashesWith(s, slots);
    return (
      <Card className="space-y-2 p-4">
        <div className="min-w-0 break-words">
          <p className="font-semibold">{hhmm(s.starts_at)}–{hhmm(s.ends_at)}</p>
          <SubjectBadge subject={subjectName(subjects, s.subject_id)} />
          {s.location && <p className="text-sm text-muted">{s.location}</p>}
          {s.notes && <p className="text-sm whitespace-pre-line text-muted">{s.notes}</p>}
          {clashes.length > 0 && <p role="status" className="text-sm font-medium text-danger">{t('student.timetable.clash')}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" aria-label={t('student.editNamed', { name: subjectName(subjects, s.subject_id)?.name ?? '' })} onClick={() => setDialog({ open: true, slot: s })}><Pencil aria-hidden="true" className="size-4" />{t('student.edit')}</Button>
          <DeleteButton name={subjectName(subjects, s.subject_id)?.name ?? ''} busy={busy} onConfirm={() => run(() => deleteSlot(s.id), 'student.deleted')} />
        </div>
      </Card>
    );
  };

  if (subjects.length === 0) return <Notice tone="info">{t('student.timetable.needSubject')}</Notice>;
  const days = view === 'day' ? [day] : [...WEEKDAYS];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t('student.timetable.title')}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <ViewToggle label={t('student.view')} value={view} onChange={setView} options={[{ value: 'day', label: t('student.timetable.viewDay') }, { value: 'week', label: t('student.timetable.viewWeek') }]} />
          <Button onClick={() => setDialog({ open: true, slot: null })}><Plus aria-hidden="true" className="size-4" />{t('student.timetable.add')}</Button>
        </div>
      </div>
      {view === 'day' && (
        <div role="group" aria-label={t('student.timetable.day')} className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d) => (
            <button key={d} type="button" aria-pressed={d === day} onClick={() => setDay(d)}
              className={cn('min-h-11 rounded-full border px-4 text-sm font-medium', d === day ? 'border-teal bg-teal text-card' : 'border-border bg-card hover:border-teal')}>
              {t(`student.weekdayShort.${d}`)}{d === todayDay && <span className="sr-only"> ({t('student.today')})</span>}
            </button>
          ))}
        </div>
      )}
      <div className={cn('grid gap-4', view === 'week' && 'md:grid-cols-2 xl:grid-cols-4')}>
        {days.map((d) => {
          const list = slotsForDay(slots, d);
          return (
            <section key={d} aria-labelledby={`day-${d}`} className="space-y-2">
              <h3 id={`day-${d}`} className={cn('font-semibold', d === todayDay && 'text-teal')}>{t(`student.weekday.${d}`)}{d === todayDay && ` · ${t('student.today')}`}</h3>
              {list.length === 0 ? <p className="text-sm text-muted">{t('student.timetable.freeDay')}</p> : <ul className="space-y-2">{list.map((s) => <li key={s.id}>{entry(s)}</li>)}</ul>}
            </section>
          );
        })}
      </div>
      <SlotDialog slot={dialog.slot} day={view === 'day' ? day : todayDay} subjects={subjects} open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
    </div>
  );
}
