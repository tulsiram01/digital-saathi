import { useTranslation } from 'react-i18next';
import { PageHeading } from '@/components/common/PageHeading';
import { Card } from '@/components/ui/card';

export function AboutPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      <PageHeading title={t('nav.about')} intro={t('app.tagline')} />
      {(['what', 'content', 'privacy', 'independent'] as const).map((id) => (
        <Card key={id}>
          <h2 className="font-semibold">{t(`about.${id}.title`)}</h2>
          <p className="mt-1 text-muted">{t(`about.${id}.body`)}</p>
        </Card>
      ))}
    </div>
  );
}
