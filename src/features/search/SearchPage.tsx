import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { PageHeading } from '@/components/common/PageHeading';
import { ErrorState, LoadingState, Notice } from '@/components/common/states';
import { Card } from '@/components/ui/card';
import { useAsync } from '@/features/content/useAsync';
import { localized } from '@/lib/localize';
import { search } from './api';
import { searchSchema } from './logic';
import { SearchBox } from './SearchBox';

function Results({ term }: { term: string }) {
  const { t, i18n } = useTranslation();
  const result = useAsync(term, () => search(term, 30));
  if (result.status === 'loading') return <LoadingState />;
  if (result.status === 'error') return <ErrorState message={t('content.loadError')} onRetry={result.retry} />;
  const { hits, databaseFailed } = result.data;
  return (
    <div className="space-y-3" aria-live="polite">
      {databaseFailed && <Notice tone="error">{t('search.partial')}</Notice>}
      {hits.length === 0 ? (
        <Notice tone="info">{t('search.none', { term })}</Notice>
      ) : (
        <>
          <p className="text-sm text-muted">{t('search.found', { count: hits.length, term })}</p>
          <ul className="space-y-2">
            {hits.map((hit) => (
              <li key={hit.key}>
                <Card className="p-0">
                  <Link to={hit.to} className="flex min-h-14 items-center justify-between gap-3 rounded-2xl px-4 py-3 hover:bg-teal-soft">
                    <span className="font-medium">{localized(hit, 'title', i18n.language)}</span>
                    <span className="shrink-0 text-xs text-muted">{t(`search.kinds.${hit.kind}`)}</span>
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function SearchPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const raw = params.get('q') ?? '';
  const parsed = searchSchema.safeParse(raw);
  return (
    <div className="space-y-5">
      <PageHeading title={t('search.title')} />
      <SearchBox key={raw} initialTerm={raw} />
      {parsed.success ? <Results term={parsed.data} /> : raw && <Notice tone="info">{t(parsed.error.issues[0]?.message ?? 'search.tooShort')}</Notice>}
    </div>
  );
}
