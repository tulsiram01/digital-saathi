import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormField } from '@/components/common/FormField';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { Line, SimpleCalculator, Values } from './definitions';
import { FormActions } from './FormActions';
import { ResultPanel } from './ResultPanel';

export function SimpleForm({ calculator, title }: { calculator: SimpleCalculator; title: string }) {
  const { t, i18n } = useTranslation();
  const [lines, setLines] = useState<Line[] | null>(null);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(calculator.schema),
    defaultValues: calculator.defaults(),
  });
  const plain = new Intl.NumberFormat(i18n.language === 'hi' ? 'hi-IN' : 'en-IN');

  return (
    <>
      <form
        noValidate
        onSubmit={handleSubmit((values) => setLines(calculator.compute(values)), () => setLines(null))}
        // A shown result must never disagree with the inputs.
        onChange={() => setLines(null)}
        className="space-y-4"
      >
        {calculator.fields.map((field) => (
          <FormField
            key={field.name}
            label={t(field.labelKey)}
            hint={field.range && t('tools.range', { min: plain.format(field.range.min), max: plain.format(field.range.max) })}
            error={errors[field.name]?.message}
          >
            {(props) =>
              field.type === 'select' ? (
                <Select {...props} {...register(field.name)}>
                  {field.options?.map((option) => <option key={option.value} value={option.value}>{t(option.labelKey)}</option>)}
                </Select>
              ) : (
                <Input {...props} type={field.type === 'date' ? 'date' : 'text'} inputMode={field.type === 'number' ? 'decimal' : undefined} {...register(field.name)} />
              )
            }
          </FormField>
        ))}
        <FormActions onReset={() => { reset(calculator.defaults()); setLines(null); }} />
      </form>
      <div role="status">{lines && <ResultPanel title={title} lines={lines} note={t('tools.estimate')} />}</div>
    </>
  );
}
