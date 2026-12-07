import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { LANGUAGES } from '@/lib/language';

const names = { hi: 'हिन्दी', en: 'English' } as const;

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  return (
    <div role="group" aria-label={t('nav.language')} className="flex gap-1 rounded-xl bg-card p-1">
      {LANGUAGES.map((language) => (
        <Button
          key={language}
          lang={language}
          variant={i18n.language === language ? 'default' : 'ghost'}
          className="px-3"
          aria-pressed={i18n.language === language}
          onClick={() => void i18n.changeLanguage(language)}
        >
          {names[language]}
        </Button>
      ))}
    </div>
  );
}
