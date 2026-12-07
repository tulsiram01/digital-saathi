import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { ErrorState, LoadingState, Notice } from '@/components/common/states';
import { useRoles } from '@/features/auth/roles-context';

/** Admins and moderators. Nest inside ProtectedRoute. UX guard only: row security and RPCs re-check the role. */
export function StaffRoute() {
  const { t } = useTranslation();
  const { status, roles, reload } = useRoles();
  if (status === 'loading') return <LoadingState />;
  if (status === 'error') return <ErrorState message={t('admin.rolesError')} onRetry={reload} />;
  if (!roles.includes('admin') && !roles.includes('moderator')) return <Notice tone="error">{t('admin.forbidden')}</Notice>;
  return <Outlet />;
}
