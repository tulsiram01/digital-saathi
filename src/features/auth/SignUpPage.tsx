import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { FormField } from '@/components/common/FormField';
import { PageCard } from '@/components/common/PageCard';
import { Notice } from '@/components/common/states';
import { Input } from '@/components/ui/input';
import { requireSupabase } from '@/lib/supabase';
import { AuthForm } from './AuthForm';
import { useAuth } from './context';
import { authErrorKey } from './errors';
import { ResendVerification } from './ResendVerification';
import { signUpSchema, type SignUpValues } from './schemas';

export function SignUpPage() {
  const { t, i18n } = useTranslation();
  const { status } = useAuth();
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit(async ({ fullName, email, password }) => {
    setErrorKey(null);
    try {
      const { data, error } = await requireSupabase().auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, preferred_language: i18n.language },
          emailRedirectTo: `${window.location.origin}/sign-in`,
        },
      });
      if (error) setErrorKey(authErrorKey(error));
      else if (!data.session) setSentTo(email);
    } catch (error) {
      setErrorKey(authErrorKey(error));
    }
  });

  if (status === 'authenticated') return <Navigate to="/profile" replace />;

  return (
    <PageCard title={t('auth.signUpTitle')}>
      {sentTo ? (
        <>
          <Notice tone="success">{t('auth.checkEmail')}</Notice>
          <ResendVerification email={sentTo} />
        </>
      ) : (
        <AuthForm onSubmit={onSubmit} submitLabel={t('auth.signUpAction')} submitting={isSubmitting} errorKey={errorKey}>
          <FormField label={t('auth.fullName')} error={errors.fullName?.message}>
            {(field) => <Input {...field} autoComplete="name" {...register('fullName')} />}
          </FormField>
          <FormField label={t('auth.email')} error={errors.email?.message}>
            {(field) => <Input {...field} type="email" autoComplete="email" {...register('email')} />}
          </FormField>
          <FormField label={t('auth.password')} hint={t('auth.passwordHint')} error={errors.password?.message}>
            {(field) => <Input {...field} type="password" autoComplete="new-password" {...register('password')} />}
          </FormField>
        </AuthForm>
      )}
      <Link to="/sign-in" className="block text-sm text-teal underline">{t('auth.haveAccount')}</Link>
    </PageCard>
  );
}
