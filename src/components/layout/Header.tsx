import { LogIn, Search, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/context';
import { SignOutButton } from '@/features/auth/SignOutButton';
import { PUBLIC_NAV } from '@/lib/navigation';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MobileMenu } from './MobileMenu';
import { NavLinks } from './NavLinks';
import { ThemeToggle } from './ThemeToggle';

export function Header() {
  const { t } = useTranslation();
  const { status } = useAuth();
  return (
    <header className="border-b border-border bg-card">
      <div className="border-b-4 border-teal bg-brand text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="leading-tight">
            <span className="block text-lg font-bold">{t('app.name')}</span>
            <span className="block text-xs text-on-brand-muted">{t('app.subtitle')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <Button asChild variant="outline" className="px-3">
              <Link to="/search" aria-label={t('search.label')}>
                <Search aria-hidden="true" className="size-4" />
              </Link>
            </Button>
            {status === 'anonymous' && (
              <Button asChild variant="outline" className="hidden px-3 sm:inline-flex">
                <Link to="/sign-in"><LogIn aria-hidden="true" className="size-4" />{t('nav.signIn')}</Link>
              </Button>
            )}
            {status === 'authenticated' && (
              <>
                <Button asChild variant="outline" className="hidden px-3 sm:inline-flex">
                  <Link to="/profile"><UserRound aria-hidden="true" className="size-4" />{t('nav.profile')}</Link>
                </Button>
                <SignOutButton />
              </>
            )}
            <MobileMenu />
          </div>
        </div>
      </div>
      <nav aria-label={t('nav.main')} className="mx-auto hidden max-w-7xl px-4 py-1 xl:block">
        <NavLinks items={PUBLIC_NAV} className="flex justify-between gap-1" />
      </nav>
    </header>
  );
}
