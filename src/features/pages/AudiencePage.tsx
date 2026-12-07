import { useTranslation } from 'react-i18next';
import { PageHeading } from '@/components/common/PageHeading';
import { Section } from '@/components/common/Section';
import { CategoryArticles, CategoryServices } from './CategoryContent';

/** Government, Students and Farmers share one layout over their category's content. */
export function AudiencePage({ page, category }: { page: 'government' | 'students' | 'farmers'; category: string }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-8" key={page}>
      <PageHeading title={t(`audience.${page}.title`)} intro={t(`audience.${page}.intro`)} />
      <Section title={t('content.services')}><CategoryServices category={category} /></Section>
      <Section title={t('content.guides')}><CategoryArticles category={category} /></Section>
    </div>
  );
}
