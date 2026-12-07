import { useTranslation } from 'react-i18next';
import { PUBLIC_NAV } from '@/lib/navigation';
import { NavLinks } from './NavLinks';

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-border bg-card px-4 py-8 text-sm text-muted">
      <div className="mx-auto max-w-5xl space-y-4">
        <p className="text-base font-semibold text-fg">{t('app.tagline')}</p>
        <nav aria-label={t('nav.footer')}>
          <NavLinks items={PUBLIC_NAV} className="grid grid-cols-2 gap-1 sm:grid-cols-5" />
        </nav>
        <p className="border-t border-border pt-4">{t('footer.disclaimer')}</p>
      </div>
    </footer>
  );
}
