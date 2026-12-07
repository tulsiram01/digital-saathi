import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/ui/toast-context';
import { useWorkspace } from './workspace';

/** Runs a save or delete, shows a success or error message, and refreshes the workspace. */
export function useAction() {
  const { t } = useTranslation();
  const toast = useToast();
  const { reload } = useWorkspace();
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>, successKey: string): Promise<boolean> {
    setBusy(true);
    try {
      await action();
      toast(t(successKey));
      reload();
      return true;
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
      toast(t(code === '23505' ? 'student.errors.duplicate' : code === '23503' ? 'student.errors.missingRef' : 'student.errors.generic'), 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy };
}
