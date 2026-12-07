import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { LANGUAGE_STORAGE_KEY, pickLanguage } from '@/lib/language';
import en from './locales/en.json';
import hi from './locales/hi.json';

function savedLanguage(): string | null {
  try { return localStorage.getItem(LANGUAGE_STORAGE_KEY); } catch { return null; }
}

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
  try { localStorage.setItem(LANGUAGE_STORAGE_KEY, language); } catch { /* storage unavailable */ }
});

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, hi: { translation: hi } },
  lng: pickLanguage(savedLanguage(), navigator.languages),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
