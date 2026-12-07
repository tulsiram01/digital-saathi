import type { ReactNode } from 'react';
import { useDocumentTitle } from './PageHeading';
import { Card } from '@/components/ui/card';

export function PageCard({ title, children }: { title: string; children: ReactNode }) {
  useDocumentTitle(title);
  return (
    <Card className="mx-auto w-full max-w-md space-y-5">
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
    </Card>
  );
}
