import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { FormField } from '@/components/common/FormField';
import { PageHeading } from '@/components/common/PageHeading';
import { Section } from '@/components/common/Section';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/dialog';
import { fieldClass } from '@/components/ui/field-class';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast-context';
import { useAuth } from '@/features/auth/context';
import { AsyncContent } from '@/features/content/AsyncContent';
import { formatDate } from '@/lib/localize';
import { deleteFeedback, listMyFeedback, sendFeedback, type Feedback } from './api';
import { feedbackSchema, type FeedbackValues } from './schema';

function FeedbackForm({ onSent }: { onSent: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FeedbackValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: { category: 'suggestion', message: '' },
  });
  const onSubmit = handleSubmit(async (values) => {
    try {
      await sendFeedback(values);
      reset();
      toast(t('feedback.sent'));
      onSent();
    } catch {
      toast(t('auth.errors.generic'), 'error');
    }
  });
  return (
    <Card>
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <FormField label={t('feedback.category')} error={errors.category?.message}>
          {(field) => (
            <Select {...field} {...register('category')}>
              {feedbackSchema.shape.category.options.map((value) => <option key={value} value={value}>{t(`feedback.categories.${value}`)}</option>)}
            </Select>
          )}
        </FormField>
        <FormField label={t('feedback.message')} hint={t('feedback.privacy')} error={errors.message?.message}>
          {(field) => <textarea {...field} rows={5} className={fieldClass} {...register('message')} />}
        </FormField>
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? t('common.loading') : t('feedback.send')}</Button>
      </form>
    </Card>
  );
}

function FeedbackItem({ item, onDeleted }: { item: Feedback; onDeleted: () => void }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      await deleteFeedback(item.id);
      setOpen(false);
      toast(t('feedback.deleted'));
      onDeleted();
    } catch {
      toast(t('auth.errors.generic'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-2 p-4">
      <p className="text-xs text-muted">
        {formatDate(item.created_at, i18n.language)} · {t(`feedback.categories.${item.category}`)} · {t(`feedback.statuses.${item.status}`)}
      </p>
      <p className="break-words whitespace-pre-line">{item.message}</p>
      {item.staff_reply && <Notice tone="info">{t('feedback.reply')}: {item.staff_reply}</Notice>}
      <Modal open={open} onOpenChange={setOpen} title={t('feedback.deleteTitle')} description={t('feedback.deleteBody')} trigger={<Button variant="outline">{t('feedback.delete')}</Button>}>
        <Button variant="outline" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
        <Button disabled={busy} onClick={() => void remove()}>{busy ? t('common.loading') : t('feedback.delete')}</Button>
      </Modal>
    </Card>
  );
}

function MyFeedback({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((n) => n + 1);
  return (
    <>
      <FeedbackForm onSent={refresh} />
      <Section title={t('feedback.mine')}>
        <AsyncContent cacheKey={`feedback-${userId}-${version}`} load={() => listMyFeedback(userId)} isEmpty={(d) => d.length === 0} emptyText={t('feedback.none')}>
          {(items) => <ul className="space-y-3">{items.map((item) => <li key={item.id}><FeedbackItem item={item} onDeleted={refresh} /></li>)}</ul>}
        </AsyncContent>
      </Section>
    </>
  );
}

export function ContactPage() {
  const { t } = useTranslation();
  const { status, user } = useAuth();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeading title={t('nav.contact')} intro={t('feedback.intro')} />
      <Notice tone="info">{t('feedback.notEmergency')} <Link to="/emergency" className="font-semibold underline">{t('nav.emergency')}</Link></Notice>
      {user && <MyFeedback key={user.id} userId={user.id} />}
      {status === 'anonymous' && (
        <Button asChild><Link to="/sign-in?from=%2Fcontact">{t('feedback.signIn')}</Link></Button>
      )}
      {status === 'unconfigured' && <Notice tone="info">{t('common.notConfigured')}</Notice>}
    </div>
  );
}
