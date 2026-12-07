import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { PageHeading } from '@/components/common/PageHeading';
import { Card } from '@/components/ui/card';
import { fetchArticle, fetchService } from '@/features/content/api';
import { AsyncContent } from '@/features/content/AsyncContent';
import { ExternalAction, SourceLine } from '@/features/content/cards';
import { isUuid, localized } from '@/lib/localize';

export function ServiceDetailPage() {
  const { t, i18n } = useTranslation();
  const { serviceId = '' } = useParams();
  return (
    <AsyncContent cacheKey={`service-${serviceId}`} load={() => (isUuid(serviceId) ? fetchService(serviceId) : Promise.resolve(null))} isEmpty={(d) => d === null} emptyText={t('content.notAvailable')}>
      {(service) => service && (
        <article className="space-y-4">
          <PageHeading title={localized(service, 'name', i18n.language)} />
          <Card className="space-y-3">
            <p className="whitespace-pre-line">{localized(service, 'description', i18n.language)}</p>
            {service.official_url && <ExternalAction href={service.official_url}>{t('content.official')}</ExternalAction>}
            <SourceLine url={service.source_url} date={service.verified_at} />
          </Card>
        </article>
      )}
    </AsyncContent>
  );
}

export function ArticlePage() {
  const { t, i18n } = useTranslation();
  const { slug = '' } = useParams();
  return (
    <AsyncContent cacheKey={`article-${slug}`} load={() => fetchArticle(slug)} isEmpty={(d) => d === null} emptyText={t('content.notAvailable')}>
      {(article) => article && (
        <article className="space-y-4">
          <PageHeading title={localized(article, 'title', i18n.language)} />
          {/* Rendered as plain text, never as HTML. */}
          <Card className="space-y-3">
            <p className="whitespace-pre-line">{localized(article, 'body', i18n.language)}</p>
            <SourceLine url={article.source_url} />
          </Card>
        </article>
      )}
    </AsyncContent>
  );
}
