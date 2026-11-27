import { useTranslation } from 'react-i18next';
import { languages, type Language } from '@/i18n';
import { Segmented } from '@/components/ui';

export function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  return (
    <Segmented<Language>
      compact
      label={t('language.label')}
      value={i18n.language as Language}
      onChange={(language) => void i18n.changeLanguage(language)}
      options={languages.map((language) => ({ value: language, label: language.toUpperCase() }))}
    />
  );
}
