import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Section } from '@/components/common/Section';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormDialog } from '@/components/ui/form-dialog';
import { formatDate } from '@/lib/localize';
import { deleteSession, saveSession, type Session, type Subject } from './api';
import { COLOR_HEX } from './colors';
import { AreaField, SelectField, TextField } from './fields';
import { completion, formatMinutes, lastSevenDays, startOfWeek, studyStreak, weeklyProgress } from './logic';
import { DeleteButton, SubjectBadge, subjectName } from './parts';
import { sessionSchema, type SessionForm } from './schemas';
import { useAction } from './useMutation';
import { useWorkspace } from './workspace';

export function Duration({ minutes }: { minutes: number }) {
  const { t } = useTranslation();
  const { hours, minutes: m } = formatMinutes(minutes);
  return <>{hours > 0 ? t('student.progress.hm', { h: hours, m }) : t('student.progress.m', { m })}</>;
}

export function Bar({ percent, color, label }: { percent: number; color: string; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-3 w-full overflow-hidden rounded-full bg-surface">
      <div className="h-full rounded-full" style={{ width: `${percent}%`, backgroundColor: color }} />
    </div>
  );
}

function SessionDialog({ session, today, subjects, open, onOpenChange }: { session: Session | null; today: string; subjects: Subject[]; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { run, busy } = useAction();
  const values = (): SessionForm => ({ subject_id: session?.subject_id ?? subjects[0]?.id ?? '', studied_on: session?.studied_on ?? today, minutes: String(session?.minutes ?? 30), notes: session?.notes ?? '' });
  const form = useForm<SessionForm>({ resolver: zodResolver(sessionSchema), defaultValues: values() });
  useEffect(() => { if (open) form.reset(values()); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (v) => { if (await run(() => saveSession(session?.id ?? null, v), 'student.saved')) onOpenChange(false); });
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={t(session ? 'student.progress.editSession' : 'student.progress.logSession')}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <SelectField form={form} name="subject_id" label={t('student.subject')} options={[{ value: '', label: t('student.none') }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]} />
        <TextField form={form} name="studied_on" type="date" label={t('student.progress.date')} />
        <TextField form={form} name="minutes" inputMode="numeric" label={t('student.progress.minutes')} />
        <AreaField form={form} name="notes" label={t('student.progress.notes')} rows={2} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('student.save')}</Button>
        </div>
      </form>
    </FormDialog>
  );
}

export function ProgressPage() {
  const { t, i18n } = useTranslation();
  const { subjects, tasks, sessions, today } = useWorkspace();
  const { run, busy } = useAction();
  const [dialog, setDialog] = useState<{ open: boolean; session: Session | null }>({ open: false, session: null });
  const week = weeklyProgress(sessions, subjects, startOfWeek(today));
  const days = lastSevenDays(sessions, today);
  const peak = Math.max(1, ...days.map((d) => d.minutes));
  const assignments = tasks.filter((x) => x.kind === 'assignment');
  const overall = completion(assignments);
  const locale = i18n.language === 'hi' ? 'hi-IN' : 'en-IN';
  const dayName = (iso: string) => new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t('student.progress.title')}</h2>
        <Button onClick={() => setDialog({ open: true, session: null })}><Plus aria-hidden="true" className="size-4" />{t('student.progress.logSession')}</Button>
      </div>

      <ul className="grid gap-3 sm:grid-cols-3">
        <li><Card className="p-4"><p className="text-sm text-muted">{t('student.progress.thisWeek')}</p><p className="text-2xl font-bold"><Duration minutes={week.total} /></p></Card></li>
        <li><Card className="p-4"><p className="text-sm text-muted">{t('student.progress.streak')}</p><p className="text-2xl font-bold">{t('student.progress.days', { count: studyStreak(sessions, today) })}</p></Card></li>
        <li><Card className="space-y-2 p-4"><p className="text-sm text-muted">{t('student.progress.assignmentsDone')}</p><p className="text-2xl font-bold">{t('student.progress.of', { done: overall.done, total: overall.total })}</p><Bar percent={overall.percent} color="var(--color-teal)" label={t('student.progress.assignmentsDone')} /></Card></li>
      </ul>

      <Section title={t('student.progress.last7')}>
        <Card className="p-4">
          <div className="flex h-36 items-end gap-2" aria-hidden="true">
            {days.map((d) => (
              <div key={d.date} className="flex h-full flex-1 flex-col justify-end gap-1 text-center">
                <div className="w-full rounded-t bg-teal" style={{ height: `${Math.round((d.minutes / peak) * 100)}%`, minHeight: d.minutes ? 4 : 0 }} />
                <span className="text-xs text-muted">{dayName(d.date)}</span>
              </div>
            ))}
          </div>
          <table className="sr-only">
            <caption>{t('student.progress.last7')}</caption>
            <tbody>{days.map((d) => <tr key={d.date}><th scope="row">{formatDate(d.date, i18n.language)}</th><td><Duration minutes={d.minutes} /></td></tr>)}</tbody>
          </table>
        </Card>
      </Section>

      <Section title={t('student.progress.bySubject')} intro={t('student.progress.goalNote')}>
        {subjects.length === 0 ? <p className="text-sm text-muted">{t('student.subjects.empty')}</p> : (
          <ul className="space-y-3">
            {week.rows.map((row) => {
              const subject = subjectName(subjects, row.subjectId);
              const name = subject?.name ?? t('student.noSubject');
              const taskList = assignments.filter((x) => x.subject_id === row.subjectId);
              const c = completion(taskList);
              return (
                <li key={row.subjectId ?? 'none'}>
                  <Card className="space-y-2 p-4">
                    <div className="flex flex-wrap justify-between gap-2"><SubjectBadge subject={subject} /><span className="text-sm"><Duration minutes={row.minutes} />{row.goal > 0 && ` / `}{row.goal > 0 && <Duration minutes={row.goal} />}</span></div>
                    {row.percent !== null ? <Bar percent={row.percent} color={subject ? COLOR_HEX[subject.color] : 'var(--color-teal)'} label={t('student.progress.goalBar', { name })} /> : <p className="text-xs text-muted">{t('student.progress.noGoal')}</p>}
                    {row.subjectId && <p className="text-sm text-muted">{t('student.progress.subjectTasks', { done: c.done, total: c.total })}</p>}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section title={t('student.progress.recent')}>
        {sessions.length === 0 ? <p className="text-sm text-muted">{t('student.progress.noSessions')}</p> : (
          <ul className="space-y-2">
            {sessions.slice(0, 15).map((s) => (
              <li key={s.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 break-words">
                    <p className="font-medium"><Duration minutes={s.minutes} /> · {formatDate(s.studied_on, i18n.language)}</p>
                    <SubjectBadge subject={subjectName(subjects, s.subject_id)} />
                    {s.notes && <p className="text-sm text-muted">{s.notes}</p>}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" aria-label={t('student.progress.editSession')} onClick={() => setDialog({ open: true, session: s })}><Pencil aria-hidden="true" className="size-4" /></Button>
                    <DeleteButton name={formatDate(s.studied_on, i18n.language)} busy={busy} onConfirm={() => run(() => deleteSession(s.id), 'student.deleted')} />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <SessionDialog session={dialog.session} today={today} subjects={subjects} open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
    </div>
  );
}
