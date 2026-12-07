import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Section } from '@/components/common/Section';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatDate } from '@/lib/localize';
import { cn } from '@/lib/utils';
import type { Task } from './api';
import { TaskDialog, TaskRow } from './AssignmentsPage';
import { daysBetween, dueReminders, hhmm, isoWeekday, slotsForDay, sortTasks, startOfWeek, studyStreak, weeklyProgress } from './logic';
import { Duration } from './ProgressPage';
import { SubjectBadge, subjectName } from './parts';
import { useWorkspace } from './workspace';

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const { subjects, plans, tasks, slots, exams, sessions, today } = useWorkspace();
  const [dialog, setDialog] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null });

  const assignments = tasks.filter((x) => x.kind === 'assignment');
  const pending = sortTasks(assignments.filter((x) => x.status !== 'done'));
  const reminders = dueReminders(assignments, exams, today);
  const todaySlots = slotsForDay(slots, isoWeekday(today));
  const todayExams = exams.filter((e) => e.exam_on === today);
  const nextExam = exams.find((e) => e.exam_on > today);
  const week = weeklyProgress(sessions, subjects, startOfWeek(today));
  const nothingYet = subjects.length === 0 && assignments.length === 0 && exams.length === 0;

  return (
    <div className="space-y-8">
      {nothingYet && (
        <Notice tone="info">
          {t('student.dashboard.start')}{' '}
          <Link to="/students/subjects" className="font-semibold underline">{t('student.dashboard.addSubjects')}</Link>
        </Notice>
      )}

      <Section title={t('student.dashboard.reminders')} intro={t('student.dashboard.remindersNote')}>
        {reminders.length === 0 ? <p className="text-sm text-muted">{t('student.dashboard.noReminders')}</p> : (
          <ul className="space-y-2">
            {reminders.map((r) => (
              <li key={`${r.type}-${r.id}`}>
                <Card className={cn('flex flex-wrap items-center justify-between gap-2 p-4', r.daysLeft < 0 && 'border-danger')}>
                  <div className="min-w-0 break-words">
                    <p className="font-semibold">{r.type === 'exam' ? t('student.calendar.exam', { title: r.title }) : r.title}</p>
                    <p className="text-sm text-muted">{formatDate(r.date, i18n.language)}</p>
                  </div>
                  <p className={cn('font-medium', r.daysLeft < 0 && 'text-danger')}>
                    {r.daysLeft < 0 ? t('student.reminder.overdue', { count: -r.daysLeft }) : r.daysLeft === 0 ? t('student.reminder.today') : t('student.reminder.inDays', { count: r.daysLeft })}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section title={t('student.dashboard.today')} link={{ to: '/students/timetable', label: t('student.dashboard.fullTimetable') }}>
          {todaySlots.length === 0 && todayExams.length === 0 ? <p className="text-sm text-muted">{t('student.dashboard.freeToday')}</p> : (
            <ul className="space-y-2">
              {todayExams.map((e) => <li key={e.id}><Card className="border-amber-600 p-4"><p className="font-semibold">{t('student.calendar.exam', { title: e.title })}</p>{e.starts_at && <p className="text-sm text-muted">{hhmm(e.starts_at)}</p>}</Card></li>)}
              {todaySlots.map((s) => (
                <li key={s.id}>
                  <Card className="p-4">
                    <p className="font-semibold">{hhmm(s.starts_at)}–{hhmm(s.ends_at)}</p>
                    <SubjectBadge subject={subjectName(subjects, s.subject_id)} />
                    {s.location && <p className="text-sm text-muted">{s.location}</p>}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t('student.dashboard.snapshot')} link={{ to: '/students/progress', label: t('student.dashboard.fullProgress') }}>
          <ul className="grid gap-3 sm:grid-cols-2">
            <li><Card className="p-4"><p className="text-sm text-muted">{t('student.progress.thisWeek')}</p><p className="text-xl font-bold"><Duration minutes={week.total} /></p></Card></li>
            <li><Card className="p-4"><p className="text-sm text-muted">{t('student.progress.streak')}</p><p className="text-xl font-bold">{t('student.progress.days', { count: studyStreak(sessions, today) })}</p></Card></li>
            <li className="sm:col-span-2">
              <Card className="p-4">
                <p className="text-sm text-muted">{t('student.dashboard.nextExam')}</p>
                {nextExam ? (
                  <p className="font-semibold">{nextExam.title} · {t('student.exams.daysLeft', { count: daysBetween(today, nextExam.exam_on) })} ({formatDate(nextExam.exam_on, i18n.language)})</p>
                ) : <p>{t('student.exams.noneUpcoming')}</p>}
              </Card>
            </li>
          </ul>
        </Section>
      </div>

      <Section title={t('student.dashboard.pending')} link={{ to: '/students/assignments', label: t('student.dashboard.allAssignments') }}>
        {pending.length === 0 ? <p className="text-sm text-muted">{t('student.dashboard.noPending')}</p> : (
          <ul className="space-y-3">
            {pending.slice(0, 6).map((x) => <li key={x.id}><TaskRow task={x} subject={subjectName(subjects, x.subject_id)} today={today} onEdit={(task) => setDialog({ open: true, task })} /></li>)}
          </ul>
        )}
        {pending.length > 6 && <p className="text-sm text-muted">{t('student.dashboard.more', { count: pending.length - 6 })}</p>}
        <Button variant="outline" onClick={() => setDialog({ open: true, task: null })}>{t('student.assignments.add')}</Button>
      </Section>

      <TaskDialog task={dialog.task} subjects={subjects} plans={plans} open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
    </div>
  );
}
