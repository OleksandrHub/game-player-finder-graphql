export const languageCodes = [
  'uk',
  'en',
  'pl',
  'de',
  'fr',
  'es',
  'it',
  'pt',
  'cs',
  'sk',
  'ro',
  'hu',
  'bg',
  'hr',
  'sr',
  'sl',
  'lt',
  'lv',
  'et',
  'fi',
  'sv',
  'no',
  'da',
  'nl',
  'el',
  'tr',
  'ka',
  'he',
  'ar',
  'hi',
  'zh',
  'ja',
  'ko',
  'be',
  'ru',
] as const;

const PINNED = ['uk', 'en'];

export function languageName(code: string, uiLanguage: string): string {
  try {
    const name = new Intl.DisplayNames([uiLanguage], { type: 'language' }).of(code) ?? code;
    return name.charAt(0).toLocaleUpperCase(uiLanguage) + name.slice(1);
  } catch {
    return code;
  }
}

export function languageOptions(uiLanguage: string) {
  return languageCodes
    .map((code) => ({ value: code, label: languageName(code, uiLanguage) }))
    .sort((left, right) => {
      const pinned = Number(PINNED.includes(right.value)) - Number(PINNED.includes(left.value));
      return (
        pinned ||
        PINNED.indexOf(left.value) - PINNED.indexOf(right.value) ||
        left.label.localeCompare(right.label, uiLanguage)
      );
    });
}
