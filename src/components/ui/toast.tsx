import * as Toast from '@radix-ui/react-toast';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { ToastContext, type ShowToast, type ToastTone } from './toast-context';

type Item = { id: number; message: string; tone: ToastTone };

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [items, setItems] = useState<Item[]>([]);
  const nextId = useRef(0);

  const show = useCallback<ShowToast>((message, tone = 'success') => {
    nextId.current += 1;
    const id = nextId.current;
    setItems((current) => [...current, { id, message, tone }]);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      <Toast.Provider label={t('common.notifications')} duration={5000}>
        {children}
        {items.map(({ id, message, tone }) => {
          const Icon = tone === 'success' ? CircleCheck : CircleAlert;
          return (
            <Toast.Root
              key={id}
              type={tone === 'error' ? 'foreground' : 'background'}
              onOpenChange={(open) => {
                if (!open) setItems((current) => current.filter((item) => item.id !== id));
              }}
              className={cn(
                'flex items-center gap-3 rounded-xl border bg-card p-3 shadow-lg',
                tone === 'success' ? 'border-teal text-teal' : 'border-danger text-danger',
              )}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              <Toast.Description className="flex-1 text-sm font-medium">{message}</Toast.Description>
              <Toast.Close aria-label={t('common.close')} className="grid size-11 place-items-center rounded-lg">
                <X aria-hidden="true" className="size-4" />
              </Toast.Close>
            </Toast.Root>
          );
        })}
        <Toast.Viewport className="fixed right-0 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2 p-4 lg:bottom-0" />
      </Toast.Provider>
    </ToastContext.Provider>
  );
}
