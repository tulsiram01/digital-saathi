import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState, LoadingState, Notice } from '@/components/common/states';
import { supabase } from '@/lib/supabase';
import { useAsync } from './useAsync';

type Props<T> = {
  cacheKey: string;
  load: () => Promise<T>;
  isEmpty: (data: T) => boolean;
  emptyText: string;
  children: (data: T) => ReactNode;
};

function Loader<T>({ cacheKey, load, isEmpty, emptyText, children }: Props<T>) {
  const { t } = useTranslation();
  const result = useAsync(cacheKey, load);
  if (result.status === 'loading') return <LoadingState />;
  if (result.status === 'error') return <ErrorState message={t('content.loadError')} onRetry={result.retry} />;
  if (isEmpty(result.data)) return <Notice tone="info">{emptyText}</Notice>;
  return <>{children(result.data)}</>;
}

/** Loading, empty, error and "not connected" states for database content. */
export function AsyncContent<T>(props: Props<T>) {
  const { t } = useTranslation();
  if (!supabase) return <Notice tone="info">{t('content.notConfigured')}</Notice>;
  return <Loader {...props} />;
}
