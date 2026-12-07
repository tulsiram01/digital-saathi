import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { PageHeading } from '@/components/common/PageHeading';
import { Section } from '@/components/common/Section';
import { Card } from '@/components/ui/card';
import { fetchService, type Service } from '@/features/content/api';
import { AsyncContent } from '@/features/content/AsyncContent';
import { ExternalAction } from '@/features/content/cards';
import { formatDate, isUuid, localized } from '@/lib/localize';
import { BookmarkButton } from './BookmarkButton';
import { DocumentChecklist } from './DocumentChecklist';
import { isOfficialUrl, parseDocuments } from './logic';
import { OfficialNotice } from './OfficialNotice';
import { useBookmarks } from './useBookmarks';

function Detail({ service }: { service: Service }) {
  const { t, i18n } = useTranslation();
  const bookmarks = useBookmarks();
  const name = localized(service, 'name', i18n.language);
  const description = localized(service, 'description', i18n.language);
  const eligibility = localized(service, 'eligibility', i18n.language);
  const application = localized(service, 'application', i18n.language);
  const documents = parseDocuments(service.required_documents);
  const notListed = <p className="text-muted">{t('gov.notListed')}</p>;

  return (
    <article className="space-y-6">
      <Link to="/government" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal underline">
        <ArrowLeft aria-hidden="true" className="size-4" />{t('gov.back')}
      </Link>
      <PageHeading title={name} />
      <OfficialNotice />
      <Card className="flex flex-wrap items-center justify-between gap-3">
        {isOfficialUrl(service.official_url) ? (
          <div>
            <p className="text-sm text-muted">{t('gov.officialPortal')}</p>
            <ExternalAction href={service.official_url}>{t('gov.officialSite')}</ExternalAction>
          </div>
        ) : <p className="text-muted">{t('gov.noOfficialLink')}</p>}
        <BookmarkButton id={service.id} name={name} bookmarks={bookmarks} />
      </Card>

      {description && <Section title={t('gov.about')}><p className="whitespace-pre-line">{description}</p></Section>}
      <Section title={t('gov.eligibility')}>
        {eligibility ? <p className="whitespace-pre-line">{eligibility}</p> : notListed}
      </Section>
      <Section title={t('gov.documents')}>
        {documents.length > 0 ? <DocumentChecklist serviceId={service.id} items={documents} /> : notListed}
      </Section>
      <Section title={t('gov.application')}>
        {application ? <p className="whitespace-pre-line">{application}</p> : notListed}
      </Section>

      <Card className="space-y-2 text-sm">
        <h2 className="font-semibold">{t('gov.sourceTitle')}</h2>
        {service.source_name && <p>{t('gov.sourceName', { name: service.source_name })}</p>}
        {isOfficialUrl(service.source_url) && <ExternalAction href={service.source_url}>{t('gov.viewSource')}</ExternalAction>}
        {service.verified_at && <p>{t('gov.lastVerified', { date: formatDate(service.verified_at, i18n.language) })}</p>}
        <p className="text-muted">{t('gov.verifyNote')}</p>
      </Card>
    </article>
  );
}

export function ServiceDetailPage() {
  const { t } = useTranslation();
  const { serviceId = '' } = useParams();
  return (
    <AsyncContent
      cacheKey={`service-${serviceId}`}
      load={() => (isUuid(serviceId) ? fetchService(serviceId) : Promise.resolve(null))}
      isEmpty={(service) => service === null}
      emptyText={t('content.notAvailable')}
    >
      {(service) => service && <Detail service={service} />}
    </AsyncContent>
  );
}
