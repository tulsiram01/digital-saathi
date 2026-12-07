import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { PageHeading } from '@/components/common/PageHeading';
import { Section } from '@/components/common/Section';
import { fetchCategories, fetchServices } from '@/features/content/api';
import { AsyncContent } from '@/features/content/AsyncContent';
import { CategoryGrid, ServiceList } from '@/features/content/cards';
import { SearchBox } from '@/features/search/SearchBox';
import { localized } from '@/lib/localize';
import { CategoryArticles, CategoryServices } from './CategoryContent';

export function ServicesPage() {
  const { t, i18n } = useTranslation();
  const [params] = useSearchParams();
  const slug = params.get('category');
  return (
    <div className="space-y-8">
      <PageHeading title={t('nav.services')} intro={t('audience.servicesIntro')} />
      <SearchBox />
      {slug ? (
        <>
          <AsyncContent cacheKey={`category-${slug}`} load={async () => (await fetchCategories()).filter((c) => c.slug === slug)} isEmpty={(d) => d.length === 0} emptyText={t('content.noCategory')}>
            {([category]) => category && <h2 className="text-xl font-bold">{localized(category, 'name', i18n.language)}</h2>}
          </AsyncContent>
          <CategoryServices category={slug} />
          <Section title={t('content.guides')}><CategoryArticles category={slug} /></Section>
          <Link to="/services" className="inline-flex min-h-11 items-center text-sm font-semibold text-teal underline">{t('content.allCategories')}</Link>
        </>
      ) : (
        <>
          <Section title={t('home.categories')}>
            <AsyncContent cacheKey="categories" load={fetchCategories} isEmpty={(d) => d.length === 0} emptyText={t('content.noCategories')}>
              {(categories) => <CategoryGrid categories={categories} />}
            </AsyncContent>
          </Section>
          <Section title={t('content.allServices')}>
            <AsyncContent cacheKey="services-all" load={() => fetchServices()} isEmpty={(d) => d.length === 0} emptyText={t('content.noServices')}>
              {(services) => <ServiceList services={services} />}
            </AsyncContent>
          </Section>
        </>
      )}
    </div>
  );
}
