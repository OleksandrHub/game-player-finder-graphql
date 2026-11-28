import { useTranslation } from 'react-i18next';

const spokenLanguages = ['uk', 'en', 'pl'] as const;

type LanguagesFieldProps = {
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
};

export function LanguagesField({ value, onChange, error }: LanguagesFieldProps) {
  const { t } = useTranslation();
  const toggle = (code: string) =>
    onChange(value.includes(code) ? value.filter((item) => item !== code) : [...value, code]);

  return (
    <fieldset className="auth-languages" aria-invalid={error ? true : undefined}>
      <legend>{t('auth.languages')}</legend>
      {spokenLanguages.map((code) => (
        <label key={code} className="lang-option">
          <input type="checkbox" checked={value.includes(code)} onChange={() => toggle(code)} />
          {t(`auth.lang.${code}`)}
        </label>
      ))}
      {error ? <span className="field-error lang-error">{error}</span> : null}
    </fieldset>
  );
}
