import * as Label from '@radix-ui/react-label';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

type ControlProps = { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined };

type Props = {
  label: string;
  hint?: string;
  /** Translation key produced by a Zod schema. */
  error?: string | undefined;
  children: (props: ControlProps) => ReactNode;
};

export function FormField({ label, hint, error, children }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="space-y-1.5">
      <Label.Root htmlFor={id} className="block text-sm font-medium">{label}</Label.Root>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {hint && <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-danger">{t(error)}</p>}
    </div>
  );
}
