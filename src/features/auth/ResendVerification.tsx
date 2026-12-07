import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { requireSupabase } from '@/lib/supabase';
import { authErrorKey } from './errors';

export function ResendVerification({ email }: { email: string }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ tone: 'success' | 'error'; key: string } | null>(null);

  async function resend() {
    setBusy(true);
    setResult(null);
    try {
      const { error } = await requireSupabase().auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: `${window.location.origin}/sign-in` },
      });
      if (error) throw error;
      setResult({ tone: 'success', key: 'auth.resent' });
    } catch (error) {
      setResult({ tone: 'error', key: authErrorKey(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {result && <Notice tone={result.tone}>{t(result.key)}</Notice>}
      <Button variant="outline" className="w-full" disabled={busy} onClick={() => void resend()}>
        {busy ? t('common.loading') : t('auth.resend')}
      </Button>
    </div>
  );
}
