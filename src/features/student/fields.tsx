import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { FormField } from '@/components/common/FormField';
import { fieldClass } from '@/components/ui/field-class';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';

type Base<T extends FieldValues> = { form: UseFormReturn<T>; name: Path<T>; label: string; hint?: string };

const message = <T extends FieldValues>(form: UseFormReturn<T>, name: Path<T>) =>
  (form.formState.errors as Record<string, { message?: string } | undefined>)[name]?.message;

export function TextField<T extends FieldValues>({ form, name, label, hint, type = 'text', inputMode, lang }: Base<T> & { type?: string; inputMode?: 'numeric' | 'text'; lang?: string }) {
  return (
    <FormField label={label} hint={hint} error={message(form, name)}>
      {(field) => <Input {...field} type={type} inputMode={inputMode} lang={lang} {...form.register(name)} />}
    </FormField>
  );
}

export function AreaField<T extends FieldValues>({ form, name, label, hint, rows = 3 }: Base<T> & { rows?: number }) {
  return (
    <FormField label={label} hint={hint} error={message(form, name)}>
      {(field) => <textarea {...field} rows={rows} className={cn(fieldClass, 'min-h-20')} {...form.register(name)} />}
    </FormField>
  );
}

export function SelectField<T extends FieldValues>({ form, name, label, hint, options }: Base<T> & { options: { value: string; label: string }[] }) {
  return (
    <FormField label={label} hint={hint} error={message(form, name)}>
      {(field) => (
        <Select {...field} {...form.register(name)}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      )}
    </FormField>
  );
}
