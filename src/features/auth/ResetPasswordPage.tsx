import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { FormField } from '@/components/common/FormField';
import { PageCard } from '@/components/common/PageCard';
import { LoadingState, Notice } from '@/components/common/states';
import { Input } from '@/components/ui/input';
import { requireSupabase } from '@/lib/supabase';
import { AuthForm } from './AuthForm';
import { useAuth } from './context';
import { authErrorKey } from './errors';
import { resetPasswordSchema, type ResetPasswordValues } from './schemas';

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '' },
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    setErrorKey(null);
    try {
      const { error } = await requireSupabase().auth.updateUser({ password });
      if (error) setErrorKey(authErrorKey(error));
      else setDone(true);
    } catch (error) {
      setErrorKey(authErrorKey(error));
    }
  });

  if (status === 'loading') return <LoadingState />;

  return (
    <PageCard title={t('auth.resetTitle')}>
      {status === 'anonymous' ? (
        <>
          <Notice tone="error">{t('auth.invalidLink')}</Notice>
          <Link to="/forgot-password" className="block text-sm text-teal underline">{t('auth.sendLink')}</Link>
        </>
      ) : done ? (
        <>
          <Notice tone="success">{t('auth.passwordUpdated')}</Notice>
          <Link to="/profile" className="block text-sm text-teal underline">{t('nav.profile')}</Link>
        </>
      ) : (
        <AuthForm onSubmit={onSubmit} submitLabel={t('auth.savePassword')} submitting={isSubmitting} errorKey={errorKey}>
          <FormField label={t('auth.newPassword')} hint={t('auth.passwordHint')} error={errors.password?.message}>
            {(field) => <Input {...field} type="password" autoComplete="new-password" {...register('password')} />}
          </FormField>
        </AuthForm>
      )}
    </PageCard>
  );
}
