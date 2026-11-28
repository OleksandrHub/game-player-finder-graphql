import { useQuery } from '@apollo/client/react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguagesDocument } from '@/api/geo';
import { MultiSelectField } from '@/components/ui';
import { languageOptions, sortLanguages } from '@/lib/languages';

type LanguagesFieldProps = {
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
};

export function LanguagesField({ value, onChange, error }: LanguagesFieldProps) {
  const { t, i18n } = useTranslation();
  const { data } = useQuery(LanguagesDocument, { variables: { locale: i18n.language } });
  const options = useMemo(
    () =>
      data
        ? sortLanguages(
            data.languages.map((item) => ({ value: item.code, label: item.name })),
            i18n.language,
          )
        : languageOptions(i18n.language),
    [data, i18n.language],
  );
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
