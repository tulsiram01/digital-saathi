import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Section } from '@/components/common/Section';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormDialog } from '@/components/ui/form-dialog';
import { formatDate } from '@/lib/localize';
import { deletePlan, deleteSubject, savePlan, saveSubject, type Plan, type Subject } from './api';
import { AreaField, SelectField, TextField } from './fields';
import { COLORS, planSchema, subjectSchema, type PlanForm, type SubjectForm } from './schemas';
import { DeleteButton, SubjectBadge } from './parts';
import { useAction } from './useMutation';
import { useWorkspace } from './workspace';

function SubjectDialog({ subject, plans, open, onOpenChange }: { subject: Subject | null; plans: Plan[]; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { run, busy } = useAction();
  const values = (): SubjectForm => ({
    name: subject?.name ?? '', color: subject?.color ?? 'teal', weekly_goal_minutes: String(subject?.weekly_goal_minutes ?? 0), study_plan_id: subject?.study_plan_id ?? '',
  });
  const form = useForm<SubjectForm>({ resolver: zodResolver(subjectSchema), defaultValues: values() });
  useEffect(() => { if (open) form.reset(values()); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (v) => { if (await run(() => saveSubject(subject?.id ?? null, v), 'student.saved')) onOpenChange(false); });
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={t(subject ? 'student.subjects.edit' : 'student.subjects.add')}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <TextField form={form} name="name" label={t('student.subjects.name')} />
        <SelectField form={form} name="color" label={t('student.subjects.color')} options={COLORS.map((c) => ({ value: c, label: t(`student.colors.${c}`) }))} />
        <TextField form={form} name="weekly_goal_minutes" inputMode="numeric" label={t('student.subjects.goal')} hint={t('student.subjects.goalHint')} />
        <SelectField form={form} name="study_plan_id" label={t('student.subjects.plan')} options={[{ value: '', label: t('student.none') }, ...plans.map((p) => ({ value: p.id, label: p.title }))]} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('student.save')}</Button>
        </div>
      </form>
    </FormDialog>
  );
}

function PlanDialog({ plan, open, onOpenChange }: { plan: Plan | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { run, busy } = useAction();
  const values = (): PlanForm => ({ title: plan?.title ?? '', description: plan?.description ?? '', starts_on: plan?.starts_on ?? '', ends_on: plan?.ends_on ?? '' });
  const form = useForm<PlanForm>({ resolver: zodResolver(planSchema), defaultValues: values() });
  useEffect(() => { if (open) form.reset(values()); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (v) => { if (await run(() => savePlan(plan?.id ?? null, v), 'student.saved')) onOpenChange(false); });
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={t(plan ? 'student.plans.edit' : 'student.plans.add')}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <TextField form={form} name="title" label={t('student.plans.name')} />
        <AreaField form={form} name="description" label={t('student.plans.description')} />
        <TextField form={form} name="starts_on" type="date" label={t('student.plans.starts')} />
        <TextField form={form} name="ends_on" type="date" label={t('student.plans.ends')} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('student.save')}</Button>
        </div>
      </form>
    </FormDialog>
  );
}

export function SubjectsPage() {
  const { t, i18n } = useTranslation();
  const { subjects, plans, tasks } = useWorkspace();
  const { run, busy } = useAction();
  const [subjectDialog, setSubjectDialog] = useState<{ open: boolean; subject: Subject | null }>({ open: false, subject: null });
  const [planDialog, setPlanDialog] = useState<{ open: boolean; plan: Plan | null }>({ open: false, plan: null });

  return (
    <div className="space-y-10">
      <Section title={t('student.subjects.title')} intro={t('student.subjects.intro')}>
        <Button onClick={() => setSubjectDialog({ open: true, subject: null })}><Plus aria-hidden="true" className="size-4" />{t('student.subjects.add')}</Button>
        {subjects.length === 0 ? <Notice tone="info">{t('student.subjects.empty')}</Notice> : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {subjects.map((s) => (
              <li key={s.id}>
                <Card className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 break-words">
                      <h3 className="font-semibold">{s.name}</h3>
                      <SubjectBadge subject={s} />
                      <p className="text-sm text-muted">
                        {s.weekly_goal_minutes > 0 ? t('student.subjects.goalShown', { minutes: s.weekly_goal_minutes }) : t('student.subjects.noGoal')}
                        {' · '}{t('student.subjects.openTasks', { count: tasks.filter((x) => x.subject_id === s.id && x.status !== 'done').length })}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" aria-label={t('student.editNamed', { name: s.name })} onClick={() => setSubjectDialog({ open: true, subject: s })}><Pencil aria-hidden="true" className="size-4" />{t('student.edit')}</Button>
                    <DeleteButton name={s.name} busy={busy} onConfirm={() => run(() => deleteSubject(s.id), 'student.deleted')} />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted">{t('student.subjects.deleteNote')}</p>
      </Section>

      <Section title={t('student.plans.title')} intro={t('student.plans.intro')}>
        <Button onClick={() => setPlanDialog({ open: true, plan: null })}><Plus aria-hidden="true" className="size-4" />{t('student.plans.add')}</Button>
        {plans.length === 0 ? <Notice tone="info">{t('student.plans.empty')}</Notice> : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {plans.map((p) => {
              const planTasks = tasks.filter((x) => x.study_plan_id === p.id);
              const done = planTasks.filter((x) => x.status === 'done').length;
              return (
                <li key={p.id}>
                  <Card className="space-y-3">
                    <div className="min-w-0 break-words">
                      <h3 className="font-semibold">{p.title}</h3>
                      {(p.starts_on || p.ends_on) && <p className="text-sm text-muted">{[p.starts_on, p.ends_on].map((d) => (d ? formatDate(d, i18n.language) : '…')).join(' – ')}</p>}
                      {p.description && <p className="text-sm whitespace-pre-line">{p.description}</p>}
                      <p className="text-sm text-muted">{t('student.plans.tasksDone', { done, total: planTasks.length })}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" aria-label={t('student.editNamed', { name: p.title })} onClick={() => setPlanDialog({ open: true, plan: p })}><Pencil aria-hidden="true" className="size-4" />{t('student.edit')}</Button>
                      <DeleteButton name={p.title} busy={busy} onConfirm={() => run(() => deletePlan(p.id), 'student.deleted')} />
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <SubjectDialog subject={subjectDialog.subject} plans={plans} open={subjectDialog.open} onOpenChange={(open) => setSubjectDialog((d) => ({ ...d, open }))} />
      <PlanDialog plan={planDialog.plan} open={planDialog.open} onOpenChange={(open) => setPlanDialog((d) => ({ ...d, open }))} />
    </div>
  );
}
