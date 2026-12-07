import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormField } from '@/components/common/FormField';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast-context';
import { profileSchema, type ProfileValues } from './schema';

type Props = { initialValues: ProfileValues; onSave: (values: ProfileValues) => Promise<void> };

export function ProfileForm({ initialValues, onSave }: Props) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [failed, setFailed] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: initialValues,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFailed(false);
    try {
      await onSave(values);
      reset(values);
      // i18n.t, not t: saving may have just changed the language.
      toast(i18n.t('profile.saved'));
    } catch {
      setFailed(true);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      {failed && <Notice tone="error">{t('profile.saveError')}</Notice>}
      <FormField label={t('auth.fullName')} error={errors.fullName?.message}>
        {(field) => <Input {...field} autoComplete="name" {...register('fullName')} />}
      </FormField>
      <FormField label={t('profile.phone')} error={errors.phone?.message}>
        {(field) => <Input {...field} type="tel" inputMode="numeric" autoComplete="tel-national" {...register('phone')} />}
      </FormField>
      <FormField label={t('profile.language')} error={errors.preferredLanguage?.message}>
        {(field) => (
          <Select {...field} {...register('preferredLanguage')}>
            <option value="hi" lang="hi">हिन्दी</option>
            <option value="en" lang="en">English</option>
          </Select>
        )}
      </FormField>
      <FormField label={t('profile.state')} error={errors.state?.message}>
        {(field) => <Input {...field} autoComplete="address-level1" {...register('state')} />}
      </FormField>
      <FormField label={t('profile.district')} error={errors.district?.message}>
        {(field) => <Input {...field} autoComplete="address-level2" {...register('district')} />}
      </FormField>
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? t('common.loading') : t('profile.save')}
      </Button>
    </form>
  );
}
