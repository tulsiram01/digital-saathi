import { Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { PageHeading } from '@/components/common/PageHeading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Category, Service } from '@/features/content/api';
import { AsyncContent } from '@/features/content/AsyncContent';
import { CardGrid } from '@/features/content/cards';
import { useAuth } from '@/features/auth/context';
import { localized } from '@/lib/localize';
import { cn } from '@/lib/utils';
import { fetchGovCategories, fetchSavedServices, searchServices } from './api';
import { cleanTerm } from './logic';
import { OfficialNotice } from './OfficialNotice';
import { ServiceCard } from './ServiceCard';
import { useBookmarks } from './useBookmarks';

type Filters = { term: string; category: string | null; saved: boolean };

function toParams({ term, category, saved }: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (term) params.set('q', term);
  if (category) params.set('category', category);
  if (saved) params.set('saved', '1');
  return params;
}

function href(filters: Filters): string {
  const query = toParams(filters).toString();
  return query ? `/government?${query}` : '/government';
}

function Chip({ to, active, children }: { to: string; active: boolean; children: string }) {
  return (
    <Link
      to={to}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium',
        active ? 'border-teal bg-teal text-card' : 'border-border bg-card text-fg hover:border-teal',
      )}
    >
      {children}
    </Link>
  );
}

function Directory({ categories }: { categories: Category[] }) {
  const { t, i18n } = useTranslation();
  const auth = useAuth();
  const [params, setParams] = useSearchParams();
  const known = new Set(categories.map((c) => c.slug));
  const requested = params.get('category');
  const filters: Filters = {
    term: cleanTerm(params.get('q') ?? ''),
    category: requested && known.has(requested) ? requested : null,
    saved: params.get('saved') === '1' && auth.status === 'authenticated',
  };
  const [text, setText] = useState(filters.term);
  useEffect(() => setText(filters.term), [filters.term]);

  const [version, setVersion] = useState(0);
  const bookmarks = useBookmarks(() => { if (filters.saved) setVersion((n) => n + 1); });
  const names = new Map(categories.map((c) => [c.id, localized(c, 'name', i18n.language)]));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const term = cleanTerm(text);
    setParams(toParams({ ...filters, term }));
  };

  return (
    <div className="space-y-5">
      <form role="search" onSubmit={submit} className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          <label htmlFor="gov-search" className="block text-sm font-medium">{t('gov.searchLabel')}</label>
          <Input
            id="gov-search"
            type="search"
            value={text}
            maxLength={80}
            placeholder={t('gov.searchPlaceholder')}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        <Button type="submit"><Search aria-hidden="true" className="size-4" />{t('gov.searchAction')}</Button>
        {filters.term && (
          <Link to={href({ ...filters, term: '' })} className="inline-flex min-h-11 items-center text-sm font-semibold text-teal underline">
            {t('gov.clearSearch')}
          </Link>
        )}
      </form>

      <nav aria-label={t('gov.categories')}>
        <ul className="flex flex-wrap gap-2">
          <li><Chip to={href({ ...filters, category: null, saved: false })} active={!filters.category && !filters.saved}>{t('gov.all')}</Chip></li>
          {categories.map((category) => (
            <li key={category.id}>
              <Chip to={href({ ...filters, category: category.slug, saved: false })} active={filters.category === category.slug && !filters.saved}>
                {localized(category, 'name', i18n.language)}
              </Chip>
            </li>
          ))}
          {auth.status === 'authenticated' && (
            <li><Chip to={href({ term: '', category: null, saved: true })} active={filters.saved}>{t('gov.savedOnly')}</Chip></li>
          )}
        </ul>
      </nav>

      <AsyncContent<Service[]>
        cacheKey={`gov-${filters.saved ? 'saved' : `${filters.term}|${filters.category}`}-${version}`}
        load={() => (filters.saved ? fetchSavedServices() : searchServices(filters))}
        isEmpty={(list) => list.length === 0}
        emptyText={t(filters.saved ? 'gov.emptySaved' : 'gov.empty')}
      >
        {(services) => (
          <div className="space-y-3">
            <p role="status" className="text-sm text-muted">{t('gov.found', { count: services.length })}</p>
            <CardGrid>
              {services.map((service) => (
                <li key={service.id}>
                  <ServiceCard service={service} categoryName={names.get(service.category_id)} bookmarks={bookmarks} />
                </li>
              ))}
            </CardGrid>
          </div>
        )}
      </AsyncContent>
    </div>
  );
}

export function GovServicesPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <PageHeading title={t('gov.title')} intro={t('gov.intro')} />
      <OfficialNotice />
      <AsyncContent<Category[]> cacheKey="gov-categories" load={fetchGovCategories} isEmpty={() => false} emptyText="">
        {(categories) => <Directory categories={categories} />}
      </AsyncContent>
    </div>
  );
}
