import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { fieldClass } from './field-class';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}
