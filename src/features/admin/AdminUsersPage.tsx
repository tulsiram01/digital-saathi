import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { FormField } from '@/components/common/FormField';
import { ErrorState, LoadingState, Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/context';
import { useRoles } from '@/features/auth/roles-context';
import { listUsers, PAGE_SIZE, type AdminUser } from './api';
import { RoleToggle } from './RoleToggle';

const searchSchema = z.object({ search: z.string().trim().max(100, 'admin.searchTooLong') });
type SearchValues = z.infer<typeof searchSchema>;
type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; users: AdminUser[] };

export function AdminUsersPage() {
  const { t } = useTranslation();
  const { user: me } = useAuth();
  const { reload: reloadMyRoles } = useRoles();
  const [query, setQuery] = useState({ search: '', page: 0 });
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const { register, handleSubmit, formState: { errors } } = useForm<SearchValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: { search: '' },
  });

  useEffect(() => {
    let active = true;
    setLoad({ status: 'loading' });
    listUsers(query.search, query.page).then(
      (users) => { if (active) setLoad({ status: 'ready', users }); },
      () => { if (active) setLoad({ status: 'error' }); },
    );
    return () => { active = false; };
  }, [query]);

  // A new object re-runs the effect even when the values are unchanged.
  const refresh = () => setQuery((current) => ({ ...current }));
  const total = load.status === 'ready' ? Number(load.users[0]?.total ?? 0) : 0;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t('admin.title')}</h1>
      <form noValidate onSubmit={handleSubmit(({ search }) => setQuery({ search, page: 0 }))} className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1">
          <FormField label={t('admin.search')} error={errors.search?.message}>
            {(field) => <Input {...field} type="search" {...register('search')} />}
          </FormField>
        </div>
        <Button type="submit">{t('admin.searchAction')}</Button>
      </form>

      {load.status === 'loading' && <LoadingState />}
      {load.status === 'error' && <ErrorState message={t('admin.loadError')} onRetry={refresh} />}
      {load.status === 'ready' && load.users.length === 0 && <Notice tone="info">{t('admin.empty')}</Notice>}
      {load.status === 'ready' && (
        <ul className="space-y-3">
          {load.users.map((user) => (
            <li key={user.id}>
              <Card className="space-y-3">
                <div className="min-w-0 break-words">
                  <h2 className="font-semibold">{user.full_name ?? user.email}</h2>
                  <p className="text-sm text-muted">{user.email}</p>
                  <p className="text-sm text-muted">
                    {t(user.email_confirmed ? 'admin.verified' : 'admin.unverified')}
                    {' · '}
                    {user.roles.length ? user.roles.map((role) => t(`admin.roles.${role}`)).join(', ') : t('admin.roles.none')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['moderator', 'admin'] as const).map((role) => (
                    <RoleToggle
                      key={role}
                      user={user}
                      role={role}
                      onChanged={() => {
                        refresh();
                        if (user.id === me?.id) reloadMyRoles();
                      }}
                    />
                  ))}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <div className="flex justify-between gap-2">
        <Button variant="outline" disabled={query.page === 0} onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}>
          {t('admin.previous')}
        </Button>
        <Button
          variant="outline"
          disabled={(query.page + 1) * PAGE_SIZE >= total}
          onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
        >
          {t('admin.next')}
        </Button>
      </div>
    </div>
  );
}
