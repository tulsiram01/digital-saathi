import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast-context';
import { requireSupabase } from '@/lib/supabase';

export function SignOutButton() {
  const { t } = useTranslation();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      const { error } = await requireSupabase().auth.signOut();
      if (error) throw error;
      setOpen(false);
      toast(t('auth.signedOut'));
    } catch {
      toast(t('auth.errors.generic'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title={t('auth.signOutTitle')}
      description={t('auth.signOutBody')}
      trigger={
        <Button variant="outline" className="px-3" aria-label={t('nav.signOut')}>
          <LogOut aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">{t('nav.signOut')}</span>
        </Button>
      }
    >
      <Button variant="outline" onClick={() => setOpen(false)}>
        {t('common.cancel')}
      </Button>
      <Button disabled={busy} onClick={() => void signOut()}>
        {busy ? t('common.loading') : t('nav.signOut')}
      </Button>
    </Modal>
  );
}
