import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Pin, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ErrorState, LoadingState, Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormDialog } from '@/components/ui/form-dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatDate } from '@/lib/localize';
import { deleteNote, listNotes, saveNote, type Note, type Subject } from './api';
import { AreaField, SelectField, TextField } from './fields';
import { DeleteButton, SubjectBadge, subjectName } from './parts';
import { noteSchema, type NoteForm } from './schemas';
import { useAction } from './useMutation';
import { useWorkspace } from './workspace';

function NoteDialog({ note, subjects, open, onOpenChange }: { note: Note | null; subjects: Subject[]; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { run, busy } = useAction();
  const values = (): NoteForm => ({ title: note?.title ?? '', body: note?.body ?? '', subject_id: note?.subject_id ?? '', pinned: note?.pinned ?? false });
  const form = useForm<NoteForm>({ resolver: zodResolver(noteSchema), defaultValues: values() });
  useEffect(() => { if (open) form.reset(values()); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (v) => { if (await run(() => saveNote(note?.id ?? null, v), 'student.saved')) onOpenChange(false); });
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={t(note ? 'student.notes.edit' : 'student.notes.add')}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <TextField form={form} name="title" label={t('student.notes.name')} />
        <SelectField form={form} name="subject_id" label={t('student.subject')} options={[{ value: '', label: t('student.none') }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]} />
        <AreaField form={form} name="body" label={t('student.notes.body')} rows={10} />
        <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
          <input type="checkbox" className="size-5 accent-[var(--color-teal)]" {...form.register('pinned')} />
          {t('student.notes.pin')}
        </label>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('student.save')}</Button>
        </div>
      </form>
    </FormDialog>
  );
}

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; notes: Note[] };

/** Notes can be long, so they load on this page only (not with the dashboard). */
export function NotesPage() {
  const { t, i18n } = useTranslation();
  const { subjects } = useWorkspace();
  const { run, busy } = useAction();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [version, setVersion] = useState(0);
  const [query, setQuery] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [dialog, setDialog] = useState<{ open: boolean; note: Note | null }>({ open: false, note: null });

  useEffect(() => {
    let active = true;
    listNotes().then((notes) => { if (active) setLoad({ status: 'ready', notes }); }, () => { if (active) setLoad({ status: 'error' }); });
    return () => { active = false; };
  }, [version]);

  const mutate = async (action: () => Promise<void>, key: string) => { const ok = await run(action, key); if (ok) setVersion((n) => n + 1); return ok; };

  if (load.status === 'loading') return <LoadingState />;
  if (load.status === 'error') return <ErrorState message={t('student.loadError')} onRetry={() => setVersion((n) => n + 1)} />;
  const q = query.trim().toLowerCase();
  const shown = load.notes.filter((n) => (!subjectId || n.subject_id === subjectId) && (!q || `${n.title} ${n.body}`.toLowerCase().includes(q)));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t('student.notes.title')}</h2>
        <Button onClick={() => setDialog({ open: true, note: null })}><Plus aria-hidden="true" className="size-4" />{t('student.notes.add')}</Button>
      </div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="note-search" className="block text-sm font-medium">{t('student.search')}</label>
          <Input id="note-search" type="search" maxLength={80} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="note-subject" className="block text-sm font-medium">{t('student.subject')}</label>
          <Select id="note-subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">{t('student.allSubjects')}</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
      </form>
      {shown.length === 0 ? <Notice tone="info">{t(load.notes.length === 0 ? 'student.notes.empty' : 'student.noMatches')}</Notice> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {shown.map((n) => (
            <li key={n.id}>
              <Card className="h-full space-y-3 p-4">
                <div className="min-w-0 break-words">
                  <h3 className="flex items-center gap-2 font-semibold">{n.pinned && <Pin aria-label={t('student.notes.pinned')} className="size-4 text-teal" />}{n.title}</h3>
                  <SubjectBadge subject={subjectName(subjects, n.subject_id)} />
                  <p className="mt-1 line-clamp-5 text-sm whitespace-pre-line">{n.body}</p>
                  <p className="mt-1 text-xs text-muted">{t('student.notes.updated', { date: formatDate(n.updated_at, i18n.language) })}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" aria-label={t('student.editNamed', { name: n.title })} onClick={() => setDialog({ open: true, note: n })}><Pencil aria-hidden="true" className="size-4" />{t('student.edit')}</Button>
                  <DeleteButton name={n.title} busy={busy} onConfirm={() => mutate(() => deleteNote(n.id), 'student.deleted')} />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <NoteDialog note={dialog.note} subjects={subjects} open={dialog.open} onOpenChange={(open) => { setDialog((d) => ({ ...d, open })); if (!open) setVersion((n) => n + 1); }} />
    </div>
  );
}
