import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { MultiSelectField } from '@/components/ui';
import { languageOptions } from '@/lib/languages';

type LanguagesFieldProps = {
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
};

export function LanguagesField({ value, onChange, error }: LanguagesFieldProps) {
  const { t, i18n } = useTranslation();
  const options = useMemo(() => languageOptions(i18n.language), [i18n.language]);
  return (
    <MultiSelectField
      searchable
      label={t('auth.languages')}
      placeholder={t('auth.languagesPlaceholder')}
      options={options}
      value={value}
      onChange={onChange}
      error={error}
    />
  );
}
