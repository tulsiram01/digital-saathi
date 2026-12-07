import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';

type Props = { title: string; intro?: string; link?: { to: string; label: string }; children: ReactNode };

export function Section({ title, intro, link, children }: Props) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id={id} className="text-xl font-bold sm:text-2xl">{title}</h2>
          {intro && <p className="mt-1 text-sm text-muted">{intro}</p>}
        </div>
        {link && (
          <Link to={link.to} className="inline-flex min-h-11 items-center text-sm font-semibold text-teal underline">
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
