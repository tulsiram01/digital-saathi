import type { FormEventHandler, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { useAuth } from './context';

type Props = {
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  submitting: boolean;
  errorKey: string | null;
  children: ReactNode;
};

export function AuthForm({ onSubmit, submitLabel, submitting, errorKey, children }: Props) {
  const { t } = useTranslation();
  const { status } = useAuth();
  if (status === 'unconfigured') return <Notice tone="info">{t('common.notConfigured')}</Notice>;
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      {errorKey && <Notice tone="error">{t(errorKey)}</Notice>}
      {children}
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? t('common.loading') : submitLabel}
      </Button>
    </form>
  );
}
