import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { ErrorState, LoadingState, Notice } from '@/components/common/states';
import { useRoles } from '@/features/auth/roles-context';

/** Nest inside ProtectedRoute. UX guard only: admin functions re-check the role in the database. */
export function AdminRoute() {
  const { t } = useTranslation();
  const { status, roles, reload } = useRoles();
  if (status === 'loading') return <LoadingState />;
  if (status === 'error') return <ErrorState message={t('admin.rolesError')} onRetry={reload} />;
  if (!roles.includes('admin')) return <Notice tone="error">{t('admin.forbidden')}</Notice>;
  return <Outlet />;
}
