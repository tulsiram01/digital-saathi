import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { PageCard } from './PageCard';

export function ErrorFallback() {
  const { t } = useTranslation();
  return (
    <div role="alert" className="p-4">
      <PageCard title={t('error.title')}>
        <Button onClick={() => window.location.reload()}>{t('error.reload')}</Button>
      </PageCard>
    </div>
  );
}
