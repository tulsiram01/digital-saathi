import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { THEME_STORAGE_KEY } from '@/lib/theme';

export function ThemeToggle() {
  const { t } = useTranslation();
  // The class was already set by theme-init.js.
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light'); } catch { /* storage unavailable */ }
    setDark(next);
  }

  const Icon = dark ? Sun : Moon;
  return (
    <Button variant="outline" className="px-3" aria-pressed={dark} aria-label={t('theme.dark')} onClick={toggle}>
      <Icon aria-hidden="true" className="size-4" />
    </Button>
  );
}
