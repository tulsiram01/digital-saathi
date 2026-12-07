import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router';
import { LoadingState, Notice } from '@/components/common/states';
import { useAuth } from './context';

/** UX guard only. Data access is enforced by Row Level Security. */
export function ProtectedRoute() {
  const { status } = useAuth();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  if (status === 'loading') return <LoadingState />;
  if (status === 'unconfigured') return <Notice tone="info">{t('common.notConfigured')}</Notice>;
  if (status === 'anonymous') return <Navigate to={`/sign-in?from=${encodeURIComponent(pathname)}`} replace />;
  return <Outlet />;
}
