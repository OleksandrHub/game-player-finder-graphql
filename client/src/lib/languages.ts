const FALLBACK_CODES = ['uk', 'en', 'pl', 'de', 'fr', 'es', 'it', 'cs', 'sk', 'ro', 'hu', 'lt'];
const PINNED = ['uk', 'en'];

type Option = { value: string; label: string };

export function languageName(code: string, uiLanguage: string): string {
  try {
    const name = new Intl.DisplayNames([uiLanguage], { type: 'language' }).of(code) ?? code;
    return name.charAt(0).toLocaleUpperCase(uiLanguage) + name.slice(1);
  } catch {
    return code;
  }
}

export function sortLanguages(options: Option[], uiLanguage: string): Option[] {
  return [...options].sort((left, right) => {
    const leftPin = PINNED.indexOf(left.value);
    const rightPin = PINNED.indexOf(right.value);
    if (leftPin !== -1 || rightPin !== -1) {
      return (
        (leftPin === -1 ? PINNED.length : leftPin) - (rightPin === -1 ? PINNED.length : rightPin)
      );
    }
    return left.label.localeCompare(right.label, uiLanguage);
  });
}

export function languageOptions(uiLanguage: string): Option[] {
  return sortLanguages(
    FALLBACK_CODES.map((code) => ({ value: code, label: languageName(code, uiLanguage) })),
    uiLanguage,
  );
}
