import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormDialog } from '@/components/ui/form-dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatDate } from '@/lib/localize';
import { cn } from '@/lib/utils';
import { deleteTask, saveTask, setTaskDone, type Plan, type Subject, type Task } from './api';
import { AreaField, SelectField, TextField } from './fields';
import { dueState, filterTasks, sortTasks, type TaskFilter } from './logic';
import { CalendarView, DeleteButton, SubjectBadge, subjectName, ViewToggle, type CalendarItem } from './parts';
import { PRIORITIES, TASK_STATUSES, taskSchema, type TaskForm } from './schemas';
import { useAction } from './useMutation';
import { useWorkspace } from './workspace';

export function TaskDialog({ task, subjects, plans, open, onOpenChange }: { task: Task | null; subjects: Subject[]; plans: Plan[]; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { run, busy } = useAction();
  const values = (): TaskForm => ({
    title: task?.title ?? '', notes: task?.notes ?? '', due_on: task?.due_on ?? '', priority: task?.priority ?? 'medium', status: task?.status ?? 'pending',
    subject_id: task?.subject_id ?? '', study_plan_id: task?.study_plan_id ?? '', remind_days: String(task?.remind_days ?? 1),
  });
  const form = useForm<TaskForm>({ resolver: zodResolver(taskSchema), defaultValues: values() });
  useEffect(() => { if (open) form.reset(values()); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (v) => { if (await run(() => saveTask(task?.id ?? null, v), 'student.saved')) onOpenChange(false); });
  const none = { value: '', label: t('student.none') };
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={t(task ? 'student.assignments.edit' : 'student.assignments.add')}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <TextField form={form} name="title" label={t('student.assignments.name')} />
        <AreaField form={form} name="notes" label={t('student.assignments.notes')} />
        <TextField form={form} name="due_on" type="date" label={t('student.assignments.due')} />
        <SelectField form={form} name="subject_id" label={t('student.subject')} options={[none, ...subjects.map((s) => ({ value: s.id, label: s.name }))]} />
        <SelectField form={form} name="study_plan_id" label={t('student.plan')} options={[none, ...plans.map((p) => ({ value: p.id, label: p.title }))]} />
        <SelectField form={form} name="priority" label={t('student.assignments.priority')} options={PRIORITIES.map((p) => ({ value: p, label: t(`student.priority.${p}`) }))} />
        <SelectField form={form} name="status" label={t('student.assignments.status')} options={TASK_STATUSES.map((s) => ({ value: s, label: t(`student.taskStatus.${s}`) }))} />
        <TextField form={form} name="remind_days" inputMode="numeric" label={t('student.assignments.remind')} hint={t('student.assignments.remindHint')} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('student.save')}</Button>
        </div>
      </form>
    </FormDialog>
  );
}

const stateTone: Record<string, string> = { overdue: 'text-danger', today: 'text-amber-700 dark:text-amber-300', soon: 'text-amber-700 dark:text-amber-300' };

export function TaskRow({ task, subject, today, onEdit }: { task: Task; subject: Subject | undefined; today: string; onEdit: (t: Task) => void }) {
  const { t, i18n } = useTranslation();
  const { run, busy } = useAction();
  const state = dueState(task, today);
  const done = task.status === 'done';
  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={done}
          disabled={busy}
          aria-label={t(done ? 'student.assignments.reopen' : 'student.assignments.complete', { name: task.title })}
          onChange={() => void run(() => setTaskDone(task.id, !done), done ? 'student.reopened' : 'student.completed')}
          className="mt-1 size-6 shrink-0 accent-[var(--color-teal)]"
        />
        <div className="min-w-0 flex-1 break-words">
          <h3 className={cn('font-semibold', done && 'text-muted line-through')}>{task.title}</h3>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <SubjectBadge subject={subject} />
            {task.due_on && (
              <span className={cn('text-sm font-medium', stateTone[state] ?? 'text-muted')}>
                {t(`student.due.${state}`, { date: formatDate(task.due_on, i18n.language) })}
              </span>
            )}
            <span className="text-sm text-muted">{t(`student.priority.${task.priority}`)}</span>
            {task.status === 'in_progress' && <span className="text-sm text-muted">{t('student.taskStatus.in_progress')}</span>}
          </div>
          {task.notes && <p className="mt-1 text-sm whitespace-pre-line text-muted">{task.notes}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pl-9">
        <Button variant="outline" aria-label={t('student.editNamed', { name: task.title })} onClick={() => onEdit(task)}><Pencil aria-hidden="true" className="size-4" />{t('student.edit')}</Button>
        <DeleteButton name={task.title} busy={busy} onConfirm={() => run(() => deleteTask(task.id), 'student.deleted')} />
      </div>
    </Card>
  );
}

export function AssignmentsPage() {
  const { t } = useTranslation();
  const { tasks, subjects, plans, exams, today } = useWorkspace();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [dialog, setDialog] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null });
  const [filter, setFilter] = useState<Omit<TaskFilter, 'today'>>({ query: '', status: 'open', subjectId: '' });
  const assignments = tasks.filter((x) => x.kind === 'assignment');
  const shown = sortTasks(filterTasks(assignments, { ...filter, today }));
  const edit = (task: Task) => setDialog({ open: true, task });

  const calendarItems: CalendarItem[] = [
    ...assignments.filter((x) => x.due_on).map((x): CalendarItem => ({
      id: `t-${x.id}`, date: x.due_on as string, label: x.title,
      tone: dueState(x, today) === 'overdue' ? 'overdue' : x.status === 'done' ? 'done' : 'task',
      node: <TaskRow task={x} subject={subjectName(subjects, x.subject_id)} today={today} onEdit={edit} />,
    })),
    ...exams.map((e): CalendarItem => ({
      id: `e-${e.id}`, date: e.exam_on, label: e.title, tone: 'exam',
      node: <Card className="p-4"><p className="font-semibold">{t('student.calendar.exam', { title: e.title })}</p><SubjectBadge subject={subjectName(subjects, e.subject_id)} /></Card>,
    })),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t('student.assignments.title')}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <ViewToggle label={t('student.view')} value={view} onChange={setView} options={[{ value: 'list', label: t('student.viewList') }, { value: 'calendar', label: t('student.viewCalendar') }]} />
          <Button onClick={() => setDialog({ open: true, task: null })}><Plus aria-hidden="true" className="size-4" />{t('student.assignments.add')}</Button>
        </div>
      </div>

      {view === 'list' ? (
        <>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="task-search" className="block text-sm font-medium">{t('student.search')}</label>
              <Input id="task-search" type="search" maxLength={80} value={filter.query} onChange={(e) => setFilter({ ...filter, query: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="task-status" className="block text-sm font-medium">{t('student.assignments.status')}</label>
              <Select id="task-status" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value as TaskFilter['status'] })}>
                {(['open', 'overdue', 'done', 'all'] as const).map((s) => <option key={s} value={s}>{t(`student.assignments.filter.${s}`)}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="task-subject" className="block text-sm font-medium">{t('student.subject')}</label>
              <Select id="task-subject" value={filter.subjectId} onChange={(e) => setFilter({ ...filter, subjectId: e.target.value })}>
                <option value="">{t('student.allSubjects')}</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
          </form>
          <p role="status" className="text-sm text-muted">{t('student.assignments.count', { count: shown.length })}</p>
          {shown.length === 0 ? <Notice tone="info">{t(assignments.length === 0 ? 'student.assignments.empty' : 'student.noMatches')}</Notice> : (
            <ul className="space-y-3">{shown.map((x) => <li key={x.id}><TaskRow task={x} subject={subjectName(subjects, x.subject_id)} today={today} onEdit={edit} /></li>)}</ul>
          )}
        </>
      ) : <CalendarView items={calendarItems} today={today} />}

      <TaskDialog task={dialog.task} subjects={subjects} plans={plans} open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
    </div>
  );
}
