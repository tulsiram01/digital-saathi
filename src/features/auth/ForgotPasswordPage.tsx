import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { FormField } from '@/components/common/FormField';
import { PageCard } from '@/components/common/PageCard';
import { Notice } from '@/components/common/states';
import { Input } from '@/components/ui/input';
import { requireSupabase } from '@/lib/supabase';
import { AuthForm } from './AuthForm';
import { authErrorKey } from './errors';
import { forgotPasswordSchema, type ForgotPasswordValues } from './schemas';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setErrorKey(null);
    try {
      const { error } = await requireSupabase().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) setErrorKey(authErrorKey(error));
      else setSent(true);
    } catch (error) {
      setErrorKey(authErrorKey(error));
    }
  });

  return (
    <PageCard title={t('auth.forgotTitle')}>
      {sent ? (
        <Notice tone="success">{t('auth.resetSent')}</Notice>
      ) : (
        <AuthForm onSubmit={onSubmit} submitLabel={t('auth.sendLink')} submitting={isSubmitting} errorKey={errorKey}>
          <FormField label={t('auth.email')} error={errors.email?.message}>
            {(field) => <Input {...field} type="email" autoComplete="email" {...register('email')} />}
          </FormField>
        </AuthForm>
      )}
      <Link to="/sign-in" className="block text-sm text-teal underline">{t('auth.signInAction')}</Link>
    </PageCard>
  );
}
