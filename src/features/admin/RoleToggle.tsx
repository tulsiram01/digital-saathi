import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast-context';
import type { AppRole } from '@/lib/database.types';
import { setUserRole, type AdminUser } from './api';
import { adminErrorKey } from './errors';

type Props = { user: AdminUser; role: AppRole; onChanged: () => void };

export function RoleToggle({ user, role, onChanged }: Props) {
  const { t } = useTranslation();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const has = user.roles.includes(role);
  const label = t(has ? 'admin.remove' : 'admin.grant', { role: t(`admin.roles.${role}`) });

  async function apply() {
    setBusy(true);
    try {
      await setUserRole(user.id, role, !has);
      setOpen(false);
      toast(t('admin.updated'));
      onChanged();
    } catch (error) {
      toast(t(adminErrorKey(error)), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title={label}
      description={user.email}
      trigger={<Button variant="outline">{label}</Button>}
    >
      <Button variant="outline" onClick={() => setOpen(false)}>
        {t('common.cancel')}
      </Button>
      <Button disabled={busy} onClick={() => void apply()}>
        {busy ? t('common.loading') : t('admin.confirm')}
      </Button>
    </Modal>
  );
}
