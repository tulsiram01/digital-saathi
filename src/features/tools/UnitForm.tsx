import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormField } from '@/components/common/FormField';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { Line } from './definitions';
import { FormActions } from './FormActions';
import { num } from './numbers';
import { ResultPanel } from './ResultPanel';
import { unitSchema, type UnitValues } from './schemas';
import { convert, UNIT_GROUPS, unitsOf, type UnitGroup } from './units';

const defaultsFor = (group: UnitGroup, value = ''): UnitValues => {
  const [from = '', to = ''] = unitsOf(group);
  return { group, value, from, to };
};

export function UnitForm({ title }: { title: string }) {
  const { t } = useTranslation();
  const [lines, setLines] = useState<Line[] | null>(null);
  const { register, control, handleSubmit, reset, getValues, formState: { errors } } = useForm<UnitValues>({
    resolver: zodResolver(unitSchema),
    defaultValues: defaultsFor('length'),
  });
  const group = useWatch({ control, name: 'group' });
  const unit = (id: string) => t(`tools.unit.${id}`);

  const onSubmit = handleSubmit(
    (v) => {
      const result = convert(v.group, num(v.value), v.from, v.to);
      if (result === null) return setLines(null);
      setLines([{ labelKey: `tools.unit.${v.to}`, value: result, format: 'number' }]);
    },
    () => setLines(null),
  );

  return (
    <>
      <form noValidate onSubmit={onSubmit} onChange={() => setLines(null)} className="space-y-4">
        <FormField label={t('tools.quantity')} error={errors.group?.message}>
          {(props) => (
            <Select
              {...props}
              // Units from the old group would be meaningless in the new one.
              {...register('group', { onChange: (event) => reset(defaultsFor(event.target.value as UnitGroup, getValues('value'))) })}
            >
              {Object.keys(UNIT_GROUPS).map((id) => <option key={id} value={id}>{t(`tools.group.${id}`)}</option>)}
            </Select>
          )}
        </FormField>
        <FormField label={t('tools.value')} error={errors.value?.message}>
          {(props) => <Input {...props} inputMode="text" {...register('value')} />}
        </FormField>
        {(['from', 'to'] as const).map((name) => (
          <FormField key={name} label={t(`tools.${name}`)} error={errors[name]?.message}>
            {(props) => (
              <Select {...props} {...register(name)}>
                {unitsOf(group).map((id) => <option key={id} value={id}>{unit(id)}</option>)}
              </Select>
            )}
          </FormField>
        ))}
        <FormActions onReset={() => { reset(defaultsFor('length')); setLines(null); }} />
      </form>
      <div role="status">{lines && <ResultPanel title={title} lines={lines} note="" />}</div>
    </>
  );
}
