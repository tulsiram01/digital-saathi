import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormField } from '@/components/common/FormField';
import { Notice } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { electricityBill } from './calc';
import type { Line } from './definitions';
import { FormActions } from './FormActions';
import { num } from './numbers';
import { ResultPanel } from './ResultPanel';
import { electricitySchema, MAX_SLABS, type ElectricityValues } from './schemas';

// Rates start empty on purpose: tariffs differ by state, utility and connection type.
const empty = (): ElectricityValues => ({ units: '', slabs: [{ upTo: '', rate: '' }], fixed: '', tax: '', other: '' });
const optional = (value: string) => (value.trim() ? num(value) : 0);

export function ElectricityForm({ title }: { title: string }) {
  const { t } = useTranslation();
  const [bill, setBill] = useState<ReturnType<typeof electricityBill>>(null);
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<ElectricityValues>({
    resolver: zodResolver(electricitySchema),
    defaultValues: empty(),
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'slabs' });

  const onSubmit = handleSubmit(
    (v) => setBill(electricityBill(
      num(v.units),
      v.slabs.map((slab) => ({ upTo: slab.upTo.trim() ? num(slab.upTo) : null, rate: num(slab.rate) })),
      optional(v.fixed), optional(v.tax), optional(v.other),
    )),
    () => setBill(null),
  );

  const lines: Line[] = bill
    ? [
        { labelKey: 'tools.energyCharge', value: bill.energyCharge, format: 'money' },
        { labelKey: 'tools.fixedCharge', value: bill.fixedCharge, format: 'money' },
        { labelKey: 'tools.taxAmount', value: bill.tax, format: 'money' },
        { labelKey: 'tools.otherCharge', value: bill.otherCharge, format: 'money' },
        { labelKey: 'tools.estimatedTotal', value: bill.total, format: 'money' },
      ]
    : [];

  const amountInput = (name: 'units' | 'fixed' | 'tax' | 'other', label: string) => (
    <FormField label={label} error={errors[name]?.message}>
      {(props) => <Input {...props} inputMode="decimal" {...register(name)} />}
    </FormField>
  );

  return (
    <>
      <Notice tone="info">{t('tools.tariffNote')}</Notice>
      <form noValidate onSubmit={onSubmit} onChange={() => setBill(null)} className="space-y-4">
        {amountInput('units', t('tools.unitsUsed'))}
        <fieldset className="space-y-3">
          <legend className="font-semibold">{t('tools.slabs')}</legend>
          <p className="text-sm text-muted">{t('tools.slabHint')}</p>
          {fields.map((slab, index) => (
            <div key={slab.id} className="grid grid-cols-[1fr_1fr_auto] items-start gap-2">
              <FormField label={t('tools.slabUpTo', { number: index + 1 })} error={errors.slabs?.[index]?.upTo?.message}>
                {(props) => <Input {...props} inputMode="decimal" {...register(`slabs.${index}.upTo`)} />}
              </FormField>
              <FormField label={t('tools.slabRate', { number: index + 1 })} error={errors.slabs?.[index]?.rate?.message}>
                {(props) => <Input {...props} inputMode="decimal" {...register(`slabs.${index}.rate`)} />}
              </FormField>
              <Button
                variant="outline"
                className="mt-6 px-3"
                disabled={fields.length === 1}
                aria-label={t('tools.removeSlab', { number: index + 1 })}
                onClick={() => { remove(index); setBill(null); }}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </div>
          ))}
          <Button variant="outline" disabled={fields.length >= MAX_SLABS} onClick={() => { append({ upTo: '', rate: '' }); setBill(null); }}>
            <Plus aria-hidden="true" className="size-4" />
            {t('tools.addSlab')}
          </Button>
        </fieldset>
        {amountInput('fixed', t('tools.fixedInput'))}
        {amountInput('tax', t('tools.taxInput'))}
        {amountInput('other', t('tools.otherInput'))}
        <FormActions onReset={() => { reset(empty()); setBill(null); }} />
      </form>
      <div role="status" className="space-y-3">
        {bill && (
          <>
            {bill.parts.length > 0 && (
              <ul className="text-sm text-muted">
                {bill.parts.map((part, index) => (
                  <li key={index}>{t('tools.slabLine', { units: part.units, rate: part.rate, amount: part.amount.toFixed(2) })}</li>
                ))}
              </ul>
            )}
            <ResultPanel title={title} lines={lines} note={t('tools.billEstimate')} heading={t('tools.estimateHeading')} />
            <p className="text-sm font-medium">{t('tools.billEstimate')}</p>
          </>
        )}
      </div>
    </>
  );
}
