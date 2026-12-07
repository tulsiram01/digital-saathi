import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function LoadingState() {
  const { t } = useTranslation();
  return (
    <div role="status" className="space-y-4 py-2">
      <span className="sr-only">{t('common.loading')}</span>
      <Skeleton className="h-6 w-1/2" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}

const tones = {
  error: { icon: CircleAlert, className: 'border-danger/40 bg-danger-soft text-danger' },
  success: { icon: CircleCheck, className: 'border-teal/40 bg-teal-soft text-teal' },
  info: { icon: Info, className: 'border-border bg-surface text-fg' },
};

export function Notice({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  const { icon: Icon, className } = tones[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-2 rounded-lg border p-3 text-sm', className)}>
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      <Notice tone="error">{message}</Notice>
      <Button variant="outline" onClick={onRetry}>{t('common.retry')}</Button>
    </div>
  );
}
