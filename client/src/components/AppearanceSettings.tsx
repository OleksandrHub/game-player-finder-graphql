import { useTranslation } from 'react-i18next';
import { Segmented } from '@/components/ui';
import { languages, type Language } from '@/i18n';
import { accentOptions, useTheme, type ThemeMode } from '@/theme/ThemeProvider';

export function AppearanceSettings() {
  const { t, i18n } = useTranslation();
  const { mode, setMode, accent, setAccent } = useTheme();

  const modeOptions: ReadonlyArray<{ value: ThemeMode; label: string }> = [
    { value: 'dark', label: t('theme.dark') },
    { value: 'light', label: t('theme.light') },
    { value: 'system', label: t('theme.system') },
  ];

  return (
    <div className="settings">
      <div className="settings-item">
        <span className="settings-label">{t('theme.label')}</span>
        <Segmented label={t('theme.label')} options={modeOptions} value={mode} onChange={setMode} />
      </div>
      <div className="settings-item">
        <span className="settings-label">{t('accent.label')}</span>
        <div className="settings-row" role="radiogroup" aria-label={t('accent.label')}>
          {accentOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={accent === option.value}
              aria-label={t(`accent.${option.value}`)}
              title={t(`accent.${option.value}`)}
              className="swatch"
              style={{ background: `linear-gradient(135deg, ${option.from}, ${option.to})` }}
              onClick={() => setAccent(option.value)}
            />
          ))}
        </div>
      </div>
      <div className="settings-item">
        <span className="settings-label">{t('language.label')}</span>
        <Segmented<Language>
          label={t('language.label')}
          value={i18n.language as Language}
          onChange={(language) => void i18n.changeLanguage(language)}
          options={languages.map((language) => ({
            value: language,
            label: t(`language.${language}`),
          }))}
        />
      </div>
    </div>
  );
}
