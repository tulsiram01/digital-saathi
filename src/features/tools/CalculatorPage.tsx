import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { NotFoundPage } from '@/app/pages';
import { PageHeading } from '@/components/common/PageHeading';
import { Card } from '@/components/ui/card';
import { isToolId, type ToolId } from './catalog';
import { SIMPLE_CALCULATORS } from './definitions';
import { ElectricityForm } from './ElectricityForm';
import { SimpleForm } from './SimpleForm';
import { UnitForm } from './UnitForm';

function Tool({ id, title }: { id: ToolId; title: string }) {
  if (id === 'electricity') return <ElectricityForm title={title} />;
  if (id === 'units') return <UnitForm title={title} />;
  return <SimpleForm calculator={SIMPLE_CALCULATORS[id]} title={title} />;
}

export function CalculatorPage() {
  const { t } = useTranslation();
  const { toolId } = useParams();
  if (!isToolId(toolId)) return <NotFoundPage />;
  const title = t(`tools.${toolId}.title`);
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageHeading title={title} intro={t(`tools.${toolId}.body`)} />
      <Card className="space-y-4">
        <Tool key={toolId} id={toolId} title={title} />
      </Card>
      <Card className="space-y-2">
        <h2 className="font-semibold">{t('tools.howTitle')}</h2>
        <p className="text-sm whitespace-pre-line text-muted">{t(`tools.${toolId}.formula`)}</p>
      </Card>
      <Link to="/tools" className="inline-flex min-h-11 items-center text-sm font-semibold text-teal underline">{t('tools.all')}</Link>
    </div>
  );
}
