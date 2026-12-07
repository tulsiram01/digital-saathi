import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PageCard } from '@/components/common/PageCard';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <PageCard title={t('notFound.title')}>
      <Button asChild><Link to="/">{t('notFound.back')}</Link></Button>
    </PageCard>
  );
}
