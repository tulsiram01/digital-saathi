import { Search } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { localized } from '@/lib/localize';
import { cn } from '@/lib/utils';
import { search } from './api';
import { moveActive, searchSchema, type SearchHit } from './logic';

/** ARIA combobox: type for suggestions, arrows to move, Enter to open, Escape to close. */
export function SearchBox({ initialTerm = '' }: { initialTerm?: string }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const id = useId();
  const listId = `${id}-list`;
  const [term, setTerm] = useState(initialTerm);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  useEffect(() => {
    setHits([]);
    setActive(-1);
    if (term.trim().length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      void search(term.trim(), 6).then((result) => { if (current) setHits(result.hits); });
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [term]);

  const expanded = open && hits.length > 0;

  function go(hit: SearchHit) {
    setOpen(false);
    void navigate(hit.to);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = searchSchema.safeParse(term);
    if (!parsed.success) {
      setErrorKey(parsed.error.issues[0]?.message ?? 'search.tooShort');
      return;
    }
    setErrorKey(null);
    setOpen(false);
    void navigate(`/search?q=${encodeURIComponent(parsed.data)}`);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActive((current) => moveActive(current, event.key as 'ArrowDown' | 'ArrowUp', hits.length));
    } else if (event.key === 'Escape' && expanded) {
      // First Escape only closes the list; the browser default would also erase a search field.
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    } else if (event.key === 'Enter' && expanded && hits[active]) {
      event.preventDefault();
      go(hits[active]);
    }
  }

  return (
    <form role="search" noValidate onSubmit={submit} className="text-left text-fg">
      <label htmlFor={id} className="sr-only">{t('search.label')}</label>
      <div className="relative flex gap-2">
        <Input
          id={id}
          type="search"
          role="combobox"
          autoComplete="off"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined}
          aria-invalid={Boolean(errorKey)}
          aria-describedby={errorKey ? `${id}-error` : undefined}
          placeholder={t('search.placeholder')}
          value={term}
          onChange={(event) => { setTerm(event.target.value); setOpen(true); setErrorKey(null); }}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
          className="min-h-12 min-w-0 flex-1 shadow-sm"
        />
        <Button type="submit" variant="accent" className="min-h-12" aria-label={t('search.action')}>
          <Search aria-hidden="true" className="size-5" />
          <span className="hidden sm:inline">{t('search.action')}</span>
        </Button>
        <ul
          id={listId}
          role="listbox"
          aria-label={t('search.suggestions')}
          hidden={!expanded}
          className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-border bg-card shadow-lg"
        >
          {hits.map((hit, index) => (
            // Keyboard use is handled by the combobox input, which keeps focus.
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <li
              key={hit.key}
              id={`${id}-${index}`}
              role="option"
              tabIndex={-1}
              aria-selected={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => go(hit)}
              className={cn('flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-teal-soft', index === active && 'bg-teal-soft')}
            >
              <span>{localized(hit, 'title', i18n.language)}</span>
              <span className="shrink-0 text-xs text-muted">{t(`search.kinds.${hit.kind}`)}</span>
            </li>
          ))}
        </ul>
      </div>
      {errorKey && (
        <p id={`${id}-error`} role="alert" className="mt-2 inline-block rounded-md bg-danger-soft px-2 py-1 text-sm text-danger">
          {t(errorKey)}
        </p>
      )}
    </form>
  );
}
