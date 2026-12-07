import * as Dialog from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/context';
import { useRoles } from '@/features/auth/roles-context';
import { getAccountItems, PUBLIC_NAV } from '@/lib/navigation';
import { NavLinks } from './NavLinks';

export function MobileMenu() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const { roles } = useRoles();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="outline" className="px-3 xl:hidden" aria-label={t('nav.menu')}>
          <Menu aria-hidden="true" className="size-4" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-72 max-w-[85vw] overflow-y-auto bg-card p-4 text-fg shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <Dialog.Title className="font-bold">{t('nav.menu')}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" className="px-3" aria-label={t('common.close')}>
                <X aria-hidden="true" className="size-5" />
              </Button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">{t('nav.main')}</Dialog.Description>
          <nav aria-label={t('nav.main')}>
            <NavLinks items={PUBLIC_NAV} onNavigate={close} />
            <NavLinks
              items={getAccountItems(status, roles.includes('admin'), roles.includes('moderator'))}
              onNavigate={close}
              className="mt-3 border-t border-border pt-3"
            />
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
