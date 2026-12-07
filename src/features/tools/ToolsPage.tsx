import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import { FormField } from '@/components/common/FormField';
import { PageHeading } from '@/components/common/PageHeading';
import { Notice } from '@/components/common/states';
import { Input } from '@/components/ui/input';
import { CalculatorGrid } from './CalculatorGrid';
import { filterTools } from './catalog';

const querySchema = z.string().max(80, 'search.tooLong');

/** Searchable directory. The query lives in the URL so it survives Back and can be shared. */
export function ToolsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(() => (params.get('q') ?? '').slice(0, 80));
  const [error, setError] = useState<string>();
  const found = filterTools(query);

  function update(value: string) {
    const result = querySchema.safeParse(value);
    if (!result.success) return setError(result.error.issues[0]?.message);
    setError(undefined);
    setQuery(value);
    setParams(value ? { q: value } : {}, { replace: true });
  }

  return (
    <div className="space-y-6">
      <PageHeading title={t('tools.title')} intro={t('tools.intro')} />
      <div className="max-w-md">
        <FormField label={t('tools.find')} error={error}>
          {(props) => <Input {...props} type="search" value={query} onChange={(event) => update(event.target.value)} />}
        </FormField>
      </div>
      <p role="status" className="text-sm text-muted">{t('tools.shown', { shown: found.length })}</p>
      {found.length ? <CalculatorGrid ids={found.map((tool) => tool.id)} /> : <Notice tone="info">{t('tools.noMatch')}</Notice>}
    </div>
  );
}
