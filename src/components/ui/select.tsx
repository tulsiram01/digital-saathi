import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { fieldClass } from './field-class';

/** Native select: best keyboard, screen-reader and mobile behaviour. */
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(fieldClass, className)} {...props} />;
}
