import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/dialog';
import { fieldClass } from '@/components/ui/field-class';
import { useToast } from '@/components/ui/toast-context';
import { serviceErrorKey, workflowActions, type ServiceStatus, type WorkflowAction } from '@/features/govservices/logic';
import { transitionService } from './api';
import { StatusBadge } from './StatusBadge';

type Props = { serviceId: string; status: ServiceStatus; isAdmin: boolean; dirty: boolean; onChanged: () => void };

function ActionButton({ action, serviceId, note, onDone }: { action: WorkflowAction; serviceId: string; note: string; onDone: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const label = t(`adminServices.actions.${action.key}`);

  async function run() {
    setBusy(true);
    try {
      await transitionService(serviceId, action.to, note);
      setOpen(false);
      toast(t('adminServices.transitioned', { status: t(`adminServices.status.${action.to}`) }));
      onDone();
    } catch (error) {
      setOpen(false);
      toast(t(serviceErrorKey(error)), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title={label}
      description={t(`adminServices.confirm.${action.key}`)}
      trigger={<Button variant={action.tone === 'primary' ? 'default' : 'outline'}>{label}</Button>}
    >
      <Button variant="outline" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
      <Button disabled={busy} onClick={() => void run()}>{busy ? t('common.loading') : label}</Button>
    </Modal>
  );
}

/** Review steps. Buttons are a convenience: service_transition() decides what is allowed. */
export function WorkflowPanel({ serviceId, status, isAdmin, dirty, onChanged }: Props) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  const actions = workflowActions(status, isAdmin);

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-semibold">{t('adminServices.workflow')}</h2>
        <StatusBadge status={status} />
      </div>
      <p className="text-sm text-muted">{t(`adminServices.hint.${status}`)}</p>
      {dirty && <p role="status" className="text-sm font-medium text-danger">{t('adminServices.unsaved')}</p>}
      {actions.length > 0 && !dirty && (
        <>
          <div className="space-y-1.5">
            <label htmlFor="transition-note" className="block text-sm font-medium">{t('adminServices.note')}</label>
            <textarea id="transition-note" className={fieldClass} rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            {actions.map((action) => (
              <ActionButton key={action.key} action={action} serviceId={serviceId} note={note} onDone={() => { setNote(''); onChanged(); }} />
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
