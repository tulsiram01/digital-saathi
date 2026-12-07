import { useTranslation } from 'react-i18next';
import type { ServiceStatus } from '@/features/govservices/logic';
import { cn } from '@/lib/utils';

const tone: Record<ServiceStatus, string> = {
  draft: 'border-border text-muted',
  in_review: 'border-amber-500 text-amber-700 dark:text-amber-300',
  approved: 'border-teal text-teal',
  published: 'border-green-600 text-green-700 dark:text-green-400',
  archived: 'border-border text-muted line-through',
};

/** Status is always written out, never colour alone. */
export function StatusBadge({ status }: { status: ServiceStatus }) {
  const { t } = useTranslation();
  return (
    <span className={cn('inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold', tone[status])}>
      {t(`adminServices.status.${status}`)}
    </span>
  );
}
