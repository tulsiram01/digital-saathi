import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

// eslint-disable-next-line react-refresh/only-export-components
export function useDocumentTitle(title: string) {
  const { t } = useTranslation();
  const site = t('app.name');
  useEffect(() => {
    document.title = title === site ? site : `${title} – ${site}`;
  }, [title, site]);
}

export function PageHeading({ title, intro }: { title: string; intro?: string }) {
  useDocumentTitle(title);
  return (
    <header className="space-y-2">
      <h1 className="text-2xl font-bold break-words sm:text-3xl">{title}</h1>
      {intro && <p className="max-w-2xl text-muted">{intro}</p>}
    </header>
  );
}
