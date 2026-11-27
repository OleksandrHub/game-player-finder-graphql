import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import uk from './uk.json';

export const languages = ['uk', 'en'] as const;
export type Language = (typeof languages)[number];

const LANGUAGE_KEY = 'gpf.lang';

function isLanguage(value: string | null): value is Language {
  return languages.includes(value as Language);
}

function initialLanguage(): Language {
  try {
    const stored = localStorage.getItem(LANGUAGE_KEY);
    if (isLanguage(stored)) {
      return stored;
    }
  } catch {
    return 'uk';
  }
  return navigator.language.toLowerCase().startsWith('uk') ? 'uk' : 'en';
}

void i18n.use(initReactI18next).init({
  resources: { uk: { translation: uk }, en: { translation: en } },
  lng: initialLanguage(),
  fallbackLng: 'uk',
  interpolation: { escapeValue: false },
});

document.documentElement.lang = i18n.language;

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    return;
  }
});

export { i18n };
