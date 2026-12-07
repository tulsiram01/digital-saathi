import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import type { Bookmarks } from './useBookmarks';

export function BookmarkButton({ id, name, bookmarks }: { id: string; name: string; bookmarks: Bookmarks }) {
  const { t } = useTranslation();
  if (!bookmarks.canSave) {
    return (
      <Link to="/sign-in" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal underline">
        <Bookmark aria-hidden="true" className="size-4" />
        {t('gov.signInToSave')}
      </Link>
    );
  }
  const saved = bookmarks.isSaved(id);
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <Button
      variant="outline"
      aria-pressed={saved}
      aria-label={t(saved ? 'gov.unsaveLabel' : 'gov.saveLabel', { name })}
      disabled={bookmarks.isBusy(id)}
      onClick={() => void bookmarks.toggle(id)}
    >
      <Icon aria-hidden="true" className="size-4" />
      {t(saved ? 'gov.saved' : 'gov.save')}
    </Button>
  );
}
