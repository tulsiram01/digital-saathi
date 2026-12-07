import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormDialog } from '@/components/ui/form-dialog';
import { formatDate } from '@/lib/localize';
import { cn } from '@/lib/utils';
import { deleteExam, saveExam, type Exam, type Subject } from './api';
import { AreaField, SelectField, TextField } from './fields';
import { daysBetween, hhmm } from './logic';
import { CalendarView, DeleteButton, SubjectBadge, subjectName, ViewToggle } from './parts';
import { examSchema, type ExamForm } from './schemas';
import { useAction } from './useMutation';
import { useWorkspace } from './workspace';

function ExamDialog({ exam, subjects, open, onOpenChange }: { exam: Exam | null; subjects: Subject[]; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { run, busy } = useAction();
  const values = (): ExamForm => ({
    title: exam?.title ?? '', exam_on: exam?.exam_on ?? '', starts_at: hhmm(exam?.starts_at), location: exam?.location ?? '',
    notes: exam?.notes ?? '', subject_id: exam?.subject_id ?? '', remind_days: String(exam?.remind_days ?? 7),
  });
  const form = useForm<ExamForm>({ resolver: zodResolver(examSchema), defaultValues: values() });
  useEffect(() => { if (open) form.reset(values()); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (v) => { if (await run(() => saveExam(exam?.id ?? null, v), 'student.saved')) onOpenChange(false); });
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={t(exam ? 'student.exams.edit' : 'student.exams.add')}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <TextField form={form} name="title" label={t('student.exams.name')} />
        <TextField form={form} name="exam_on" type="date" label={t('student.exams.date')} />
        <TextField form={form} name="starts_at" type="time" label={t('student.exams.time')} />
        <SelectField form={form} name="subject_id" label={t('student.subject')} options={[{ value: '', label: t('student.none') }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]} />
        <TextField form={form} name="location" label={t('student.exams.location')} />
        <AreaField form={form} name="notes" label={t('student.exams.notes')} rows={2} />
        <TextField form={form} name="remind_days" inputMode="numeric" label={t('student.exams.remind')} hint={t('student.exams.remindHint')} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('student.save')}</Button>
        </div>
      </form>
    </FormDialog>
  );
}

export function ExamsPage() {
  const { t, i18n } = useTranslation();
  const { exams, subjects, today } = useWorkspace();
  const { run, busy } = useAction();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [dialog, setDialog] = useState<{ open: boolean; exam: Exam | null }>({ open: false, exam: null });
  const upcoming = exams.filter((e) => e.exam_on >= today);
  const past = exams.filter((e) => e.exam_on < today).reverse();

  const card = (e: Exam) => {
    const left = daysBetween(today, e.exam_on);
    return (
      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 break-words">
            <h3 className="font-semibold">{e.title}</h3>
            <SubjectBadge subject={subjectName(subjects, e.subject_id)} />
            <p className="text-sm text-muted">{formatDate(e.exam_on, i18n.language)}{e.starts_at ? ` · ${hhmm(e.starts_at)}` : ''}{e.location ? ` · ${e.location}` : ''}</p>
            {e.notes && <p className="text-sm whitespace-pre-line text-muted">{e.notes}</p>}
          </div>
          <p className={cn('rounded-lg border px-3 py-2 text-center font-bold', left >= 0 && left <= e.remind_days ? 'border-amber-600' : 'border-border')}>
            {left === 0 ? t('student.exams.todayBadge') : left > 0 ? t('student.exams.daysLeft', { count: left }) : t('student.exams.daysAgo', { count: -left })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" aria-label={t('student.editNamed', { name: e.title })} onClick={() => setDialog({ open: true, exam: e })}><Pencil aria-hidden="true" className="size-4" />{t('student.edit')}</Button>
          <DeleteButton name={e.title} busy={busy} onConfirm={() => run(() => deleteExam(e.id), 'student.deleted')} />
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t('student.exams.title')}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <ViewToggle label={t('student.view')} value={view} onChange={setView} options={[{ value: 'list', label: t('student.viewList') }, { value: 'calendar', label: t('student.viewCalendar') }]} />
          <Button onClick={() => setDialog({ open: true, exam: null })}><Plus aria-hidden="true" className="size-4" />{t('student.exams.add')}</Button>
        </div>
      </div>
      {exams.length === 0 ? <Notice tone="info">{t('student.exams.empty')}</Notice> : view === 'calendar' ? (
        <CalendarView today={today} items={exams.map((e) => ({ id: e.id, date: e.exam_on, label: e.title, tone: 'exam' as const, node: card(e) }))} />
      ) : (
        <>
          <section aria-labelledby="exams-up" className="space-y-3">
            <h3 id="exams-up" className="font-semibold">{t('student.exams.upcoming')}</h3>
            {upcoming.length === 0 ? <p className="text-sm text-muted">{t('student.exams.noneUpcoming')}</p> : <ul className="space-y-3">{upcoming.map((e) => <li key={e.id}>{card(e)}</li>)}</ul>}
          </section>
          {past.length > 0 && (
            <section aria-labelledby="exams-past" className="space-y-3">
              <h3 id="exams-past" className="font-semibold">{t('student.exams.past')}</h3>
              <ul className="space-y-3">{past.map((e) => <li key={e.id}>{card(e)}</li>)}</ul>
            </section>
          )}
        </>
      )}
      <ExamDialog exam={dialog.exam} subjects={subjects} open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
    </div>
  );
}
