import { useTranslation } from 'react-i18next';
import { fetchArticles, fetchServices } from '@/features/content/api';
import { AsyncContent } from '@/features/content/AsyncContent';
import { ArticleList, ServiceList } from '@/features/content/cards';

export function CategoryServices({ category, limit }: { category: string; limit?: number }) {
  const { t } = useTranslation();
  return (
    <AsyncContent cacheKey={`services-${category}-${limit}`} load={() => fetchServices({ category, limit })} isEmpty={(d) => d.length === 0} emptyText={t('content.noServices')}>
      {(services) => <ServiceList services={services} />}
    </AsyncContent>
  );
}

export function CategoryArticles({ category }: { category: string }) {
  const { t } = useTranslation();
  return (
    <AsyncContent cacheKey={`articles-${category}`} load={() => fetchArticles(category)} isEmpty={(d) => d.length === 0} emptyText={t('content.noGuides')}>
      {(articles) => <ArticleList articles={articles} />}
    </AsyncContent>
  );
}
