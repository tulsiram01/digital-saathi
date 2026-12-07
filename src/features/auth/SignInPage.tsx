import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useSearchParams } from 'react-router';
import { FormField } from '@/components/common/FormField';
import { PageCard } from '@/components/common/PageCard';
import { Notice } from '@/components/common/states';
import { Input } from '@/components/ui/input';
import { requireSupabase } from '@/lib/supabase';
import { AuthForm } from './AuthForm';
import { useAuth } from './context';
import { authErrorKey } from './errors';
import { authLinkErrorKey } from './linkError';
import { ResendVerification } from './ResendVerification';
import { safeRedirect } from './redirect';
import { signInSchema, type SignInValues } from './schemas';

export function SignInPage() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const [params] = useSearchParams();
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const [linkErrorKey] = useState(() => authLinkErrorKey(window.location.search, window.location.hash));
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setErrorKey(null);
    setUnconfirmed(null);
    try {
      const { error } = await requireSupabase().auth.signInWithPassword(values);
      if (error) setErrorKey(authErrorKey(error));
      if (error?.code === 'email_not_confirmed') setUnconfirmed(values.email);
    } catch (error) {
      setErrorKey(authErrorKey(error));
    }
  });

  if (status === 'authenticated') return <Navigate to={safeRedirect(params.get('from'))} replace />;

  return (
    <PageCard title={t('auth.signInTitle')}>
      {linkErrorKey && <Notice tone="error">{t(linkErrorKey)}</Notice>}
      <AuthForm onSubmit={onSubmit} submitLabel={t('auth.signInAction')} submitting={isSubmitting} errorKey={errorKey}>
        <FormField label={t('auth.email')} error={errors.email?.message}>
          {(field) => <Input {...field} type="email" autoComplete="email" {...register('email')} />}
        </FormField>
        <FormField label={t('auth.password')} error={errors.password?.message}>
          {(field) => <Input {...field} type="password" autoComplete="current-password" {...register('password')} />}
        </FormField>
      </AuthForm>
      {unconfirmed && <ResendVerification email={unconfirmed} />}
      <div className="flex flex-col gap-2 text-sm text-teal underline">
        <Link to="/forgot-password">{t('auth.forgotLink')}</Link>
        <Link to="/sign-up">{t('auth.noAccount')}</Link>
      </div>
    </PageCard>
  );
}
