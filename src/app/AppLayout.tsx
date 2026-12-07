import { PwaControls } from "@/features/pwa/PwaControls";
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { MobileNav } from '@/components/layout/MobileNav';
import { PageContainer } from '@/components/layout/PageContainer';
import { Sidebar } from '@/components/layout/Sidebar';

export function AppLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const previous = useRef(pathname);
  const accountArea = pathname === '/profile' || pathname === '/admin' || pathname.startsWith('/admin/');

  // Move focus to the new page so keyboard and screen-reader users start there.
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    // Bottom padding keeps content clear of the fixed mobile navigation.
    <div className="flex min-h-dvh flex-col pb-20 lg:pb-0">
      <a href="#main" className="sr-only focus:not-sr-only focus:block focus:bg-card focus:p-3">
        {t('nav.skip')}
      </a>
      <Header />
      <PwaControls />
      <div className="flex flex-1">
        {accountArea && <Sidebar />}
        <main id="main" ref={main} tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          <PageContainer>
            {/* Keyed by path so a crashed page recovers on navigation while the shell stays up. */}
            <ErrorBoundary key={pathname}>
              <Outlet />
            </ErrorBoundary>
          </PageContainer>
        </main>
      </div>
      <Footer />
      <MobileNav />
      <ScrollRestoration />
    </div>
  );
}
