import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Card } from '@/components/ui/card';
import type { Service } from '@/features/content/api';
import { ExternalAction } from '@/features/content/cards';
import { formatDate, localized } from '@/lib/localize';
import { BookmarkButton } from './BookmarkButton';
import { isOfficialUrl } from './logic';
import type { Bookmarks } from './useBookmarks';

type Props = { service: Service; categoryName?: string | undefined; bookmarks: Bookmarks };

export function ServiceCard({ service, categoryName, bookmarks }: Props) {
  const { t, i18n } = useTranslation();
  const name = localized(service, 'name', i18n.language);
  const description = localized(service, 'description', i18n.language);
  return (
    <Card className="flex h-full flex-col gap-2 p-4">
      {categoryName && <p className="text-xs font-semibold text-teal">{categoryName}</p>}
      <h3 className="font-semibold break-words">
        <Link to={`/services/${service.id}`} className="underline-offset-4 hover:underline">{name}</Link>
      </h3>
      {description && <p className="line-clamp-3 text-sm text-muted">{description}</p>}
      <p className="text-xs text-muted">
        {service.source_name && <span>{t('gov.sourceName', { name: service.source_name })}</span>}
        {service.source_name && service.verified_at && ' · '}
        {service.verified_at && t('gov.lastVerified', { date: formatDate(service.verified_at, i18n.language) })}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
        {isOfficialUrl(service.official_url) ? (
          <ExternalAction href={service.official_url}>{t('gov.officialSite')}</ExternalAction>
        ) : <span />}
        <BookmarkButton id={service.id} name={name} bookmarks={bookmarks} />
      </div>
    </Card>
  );
}
