import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/context';
import { useRoles } from '@/features/auth/roles-context';
import { getAccountItems } from '@/lib/navigation';
import { NavLinks } from './NavLinks';

/** Shown only in the signed-in account area. */
export function Sidebar() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const { roles } = useRoles();
  return (
    <aside className="hidden w-56 shrink-0 border-r border-border bg-card p-3 lg:block">
      <nav aria-label={t('nav.account')} className="sticky top-3">
        <NavLinks items={getAccountItems(status, roles.includes('admin'), roles.includes('moderator'))} className="space-y-1" />
      </nav>
    </aside>
  );
}
