import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { FormField } from '@/components/common/FormField';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/dialog';
import { fieldClass } from '@/components/ui/field-class';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast-context';
import { useRoles } from '@/features/auth/roles-context';
import type { Category, Service } from '@/features/content/api';
import { AsyncContent } from '@/features/content/AsyncContent';
import { canEdit, serviceErrorKey, type ServiceStatus } from '@/features/govservices/logic';
import { formatDate, isUuid, localized } from '@/lib/localize';
import { cn } from '@/lib/utils';
import { createService, deleteService, getAdminService, listAdminCategories, listReviews, updateService, type ServiceReview } from './api';
import { emptyValues, serviceSchema, toFormValues, type ServiceFormValues } from './schema';
import { StatusBadge } from './StatusBadge';
import { WorkflowPanel } from './WorkflowPanel';

function Area({ name, label, hint, form, rows = 4 }: { name: keyof ServiceFormValues & string; label: string; hint?: string; form: ReturnType<typeof useForm<ServiceFormValues>>; rows?: number }) {
  return (
    <FormField label={label} hint={hint} error={form.formState.errors[name]?.message as string | undefined}>
      {(field) => <textarea {...field} rows={rows} maxLength={4000} className={cn(fieldClass, 'min-h-24')} {...form.register(name as 'description_en')} />}
    </FormField>
  );
}

function Editor({ service, categories, reviews, reload }: { service: Service | null; categories: Category[]; reviews: ServiceReview[]; reload: () => void }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const { roles } = useRoles();
  const isAdmin = roles.includes('admin');
  const status = (service?.status ?? 'draft') as ServiceStatus;
  const editable = canEdit(status, isAdmin);
  const [saving, setSaving] = useState(false);

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: service ? toFormValues(service) : emptyValues(),
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'required_documents' });
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    form.reset(service ? toFormValues(service) : emptyValues());
  }, [service, form]);

  async function save(values: ServiceFormValues) {
    setSaving(true);
    try {
      if (service) {
        await updateService(service.id, values);
        toast(t(status === 'draft' ? 'adminServices.saved' : 'adminServices.savedBackToDraft'));
        reload();
      } else {
        const id = await createService(values);
        toast(t('adminServices.created'));
        void navigate(`/admin/services/${id}`, { replace: true });
      }
    } catch (error) {
      toast(t(serviceErrorKey(error)), 'error');
    } finally {
      setSaving(false);
    }
  }

  const [deleteOpen, setDeleteOpen] = useState(false);
  async function remove_() {
    if (!service) return;
    try {
      await deleteService(service.id);
      toast(t('adminServices.deleted'));
      void navigate('/admin/services', { replace: true });
    } catch (error) {
      setDeleteOpen(false);
      toast(t(serviceErrorKey(error)), 'error');
    }
  }

  const err = (name: keyof ServiceFormValues) => errors[name]?.message as string | undefined;

  return (
    <div className="space-y-5">
      <Link to="/admin/services" className="inline-flex min-h-11 items-center text-sm font-semibold text-teal underline">{t('adminServices.backToList')}</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{service ? localized(service, 'name', i18n.language) : t('adminServices.newTitle')}</h1>
        {service && <StatusBadge status={status} />}
      </div>

      {service && <WorkflowPanel serviceId={service.id} status={status} isAdmin={isAdmin} dirty={isDirty} onChanged={reload} />}
      {service && service.verified_at && (
        <p className="text-sm text-muted">{t('adminServices.verifiedOn', { date: formatDate(service.verified_at, i18n.language) })}</p>
      )}
      {!editable && <Notice tone="info">{t(status === 'archived' ? 'adminServices.readOnlyArchived' : 'adminServices.readOnlyRole')}</Notice>}
      {editable && status !== 'draft' && <Notice tone="info">{t('adminServices.editResets')}</Notice>}

      <form noValidate onSubmit={form.handleSubmit(save)} className="space-y-5">
        <fieldset disabled={!editable || saving} className="space-y-5">
          <Card className="space-y-4">
            <h2 className="font-semibold">{t('adminServices.sectionBasics')}</h2>
            <FormField label={t('adminServices.category')} error={err('category_id')}>
              {(field) => (
                <Select {...field} {...form.register('category_id')}>
                  <option value="">{t('adminServices.chooseCategory')}</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{localized(c, 'name', i18n.language)}</option>)}
                </Select>
              )}
            </FormField>
            <FormField label={t('adminServices.nameEn')} error={err('name_en')}>{(field) => <Input {...field} {...form.register('name_en')} />}</FormField>
            <FormField label={t('adminServices.nameHi')} error={err('name_hi')}>{(field) => <Input {...field} lang="hi" {...form.register('name_hi')} />}</FormField>
            <Area name="description_en" label={t('adminServices.descriptionEn')} form={form} />
            <Area name="description_hi" label={t('adminServices.descriptionHi')} form={form} />
          </Card>

          <Card className="space-y-4">
            <h2 className="font-semibold">{t('adminServices.sectionSource')}</h2>
            <p className="text-sm text-muted">{t('adminServices.sourceRule')}</p>
            <FormField label={t('adminServices.officialUrl')} hint={t('adminServices.officialUrlHint')} error={err('official_url')}>
              {(field) => <Input {...field} type="url" inputMode="url" placeholder="https://" {...form.register('official_url')} />}
            </FormField>
            <FormField label={t('adminServices.sourceName')} hint={t('adminServices.sourceNameHint')} error={err('source_name')}>
              {(field) => <Input {...field} {...form.register('source_name')} />}
            </FormField>
            <FormField label={t('adminServices.sourceUrl')} hint={t('adminServices.sourceUrlHint')} error={err('source_url')}>
              {(field) => <Input {...field} type="url" inputMode="url" placeholder="https://" {...form.register('source_url')} />}
            </FormField>
          </Card>

          <Card className="space-y-4">
            <h2 className="font-semibold">{t('adminServices.sectionGuidance')}</h2>
            <p className="text-sm text-muted">{t('adminServices.copyRule')}</p>
            <Area name="eligibility_en" label={t('adminServices.eligibilityEn')} form={form} />
            <Area name="eligibility_hi" label={t('adminServices.eligibilityHi')} form={form} />
            <Area name="application_en" label={t('adminServices.applicationEn')} form={form} />
            <Area name="application_hi" label={t('adminServices.applicationHi')} form={form} />
          </Card>

          <Card className="space-y-4">
            <h2 className="font-semibold">{t('adminServices.sectionDocuments')}</h2>
            {err('required_documents') && <p role="alert" className="text-sm text-danger">{t(err('required_documents') as string)}</p>}
            <ul className="space-y-4">
              {fields.map((item, index) => (
                <li key={item.id} className="space-y-3 rounded-lg border border-border p-3">
                  <FormField label={t('adminServices.docEn', { n: index + 1 })} error={errors.required_documents?.[index]?.en?.message}>
                    {(field) => <Input {...field} {...form.register(`required_documents.${index}.en`)} />}
                  </FormField>
                  <FormField label={t('adminServices.docHi', { n: index + 1 })} error={errors.required_documents?.[index]?.hi?.message}>
                    {(field) => <Input {...field} lang="hi" {...form.register(`required_documents.${index}.hi`)} />}
                  </FormField>
                  <Button variant="outline" onClick={() => remove(index)} aria-label={t('adminServices.removeDoc', { n: index + 1 })}>
                    <Trash2 aria-hidden="true" className="size-4" />{t('adminServices.remove')}
                  </Button>
                </li>
              ))}
            </ul>
            <Button variant="outline" onClick={() => append({ en: '', hi: '' })}>
              <Plus aria-hidden="true" className="size-4" />{t('adminServices.addDoc')}
            </Button>
          </Card>
        </fieldset>

        <div className="flex flex-wrap gap-2">
          {editable && <Button type="submit" disabled={saving}>{saving ? t('common.loading') : t('adminServices.save')}</Button>}
          {service && isAdmin && (status === 'draft' || status === 'archived') && (
            <Modal
              open={deleteOpen}
              onOpenChange={setDeleteOpen}
              title={t('adminServices.delete')}
              description={t('adminServices.confirmDelete')}
              trigger={<Button variant="outline"><Trash2 aria-hidden="true" className="size-4" />{t('adminServices.delete')}</Button>}
            >
              <Button variant="outline" onClick={() => setDeleteOpen(false)}>{t('common.cancel')}</Button>
              <Button onClick={() => void remove_()}>{t('adminServices.delete')}</Button>
            </Modal>
          )}
        </div>
      </form>

      {service && (
        <Card className="space-y-3">
          <h2 className="font-semibold">{t('adminServices.history')}</h2>
          {reviews.length === 0 ? <p className="text-sm text-muted">{t('adminServices.noHistory')}</p> : (
            <ol className="space-y-2 text-sm">
              {reviews.map((r) => (
                <li key={r.id}>
                  <span className="font-medium">{t(`adminServices.status.${r.from_status}`)} → {t(`adminServices.status.${r.to_status}`)}</span>
                  {' · '}{formatDate(r.created_at, i18n.language)}
                  {r.note && <span className="block text-muted">{r.note}</span>}
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}
    </div>
  );
}

type Loaded = { service: Service | null; categories: Category[]; reviews: ServiceReview[] };

export function ServiceEditorPage() {
  const { t } = useTranslation();
  const { serviceId } = useParams();
  const [version, setVersion] = useState(0);
  const creating = serviceId === undefined;
  const valid = creating || isUuid(serviceId);

  const load = async (): Promise<Loaded> => {
    const categories = await listAdminCategories();
    if (creating || !valid) return { service: null, categories, reviews: [] };
    const [service, reviews] = await Promise.all([getAdminService(serviceId), listReviews(serviceId)]);
    return { service, categories, reviews };
  };

  return (
    <AsyncContent<Loaded>
      cacheKey={`admin-service-${serviceId ?? 'new'}-${version}`}
      load={load}
      isEmpty={(data) => !creating && data.service === null}
      emptyText={t('adminServices.notFound')}
    >
      {(data) => <Editor service={data.service} categories={data.categories} reviews={data.reviews} reload={() => setVersion((n) => n + 1)} />}
    </AsyncContent>
  );
}
