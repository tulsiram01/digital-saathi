import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/ui/toast-context';
import { useAuth } from '@/features/auth/context';
import { addBookmark, fetchBookmarkedIds, removeBookmark } from './api';

export type Bookmarks = {
  /** False for visitors: they are offered sign-in instead. */
  canSave: boolean;
  isSaved: (id: string) => boolean;
  isBusy: (id: string) => boolean;
  toggle: (id: string) => Promise<void>;
};

/** Saved services of the signed-in user. Updates the screen first and undoes it if the save fails. */
export function useBookmarks(onChange?: () => void): Bookmarks {
  const { t } = useTranslation();
  const toast = useToast();
  const auth = useAuth();
  const userId = auth.status === 'authenticated' ? auth.user.id : null;
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    setSaved(new Set());
    if (!userId) return;
    let active = true;
    fetchBookmarkedIds().then(
      (ids) => { if (active) setSaved(new Set(ids)); },
      () => { if (active) toast(t('gov.saveLoadError'), 'error'); },
    );
    return () => { active = false; };
    // toast and t are stable enough; reloading on every language change would flash the buttons.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const toggle = useCallback(async (id: string) => {
    if (!userId || busy.has(id)) return;
    const adding = !saved.has(id);
    const set = (on: boolean) => setSaved((current) => {
      const next = new Set(current);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
    const mark = (on: boolean) => setBusy((current) => {
      const next = new Set(current);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
    set(adding);
    mark(true);
    try {
      await (adding ? addBookmark(id) : removeBookmark(id));
      toast(t(adding ? 'gov.savedToast' : 'gov.removedToast'));
      onChange?.();
    } catch {
      set(!adding);
      toast(t('gov.saveError'), 'error');
    } finally {
      mark(false);
    }
  }, [userId, busy, saved, t, toast, onChange]);

  return {
    canSave: userId !== null,
    isSaved: (id) => saved.has(id),
    isBusy: (id) => busy.has(id),
    toggle,
  };
}
