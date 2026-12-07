import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/context';
import { getBottomItems } from '@/lib/navigation';
import { NavLinks } from './NavLinks';

export function MobileNav() {
  const { t } = useTranslation();
  const { status } = useAuth();
  return (
    <nav
      aria-label={t('nav.quick')}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <NavLinks
        items={getBottomItems(status)}
        className="grid auto-cols-fr grid-flow-col"
        linkClassName="min-h-12 justify-center px-1 text-center text-xs"
      />
    </nav>
  );
}
