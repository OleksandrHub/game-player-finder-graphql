import { useTranslation } from 'react-i18next';
import { Segmented } from '@/components/ui';
import { languages, type Language } from '@/i18n';
import { accentOptions, useTheme, type Quality, type ThemeMode } from '@/theme/ThemeProvider';

export function AppearanceSettings() {
  const { t, i18n } = useTranslation();
  const { mode, setMode, accent, setAccent, quality, setQuality, cursorGlow, setCursorGlow } =
    useTheme();

  const modeOptions: ReadonlyArray<{ value: ThemeMode; label: string }> = [
    { value: 'dark', label: t('theme.dark') },
    { value: 'light', label: t('theme.light') },
    { value: 'system', label: t('theme.system') },
  ];

  const glowOptions: ReadonlyArray<{ value: 'on' | 'off'; label: string }> = [
    { value: 'on', label: t('effects.on') },
    { value: 'off', label: t('effects.off') },
  ];

  const qualityOptions: ReadonlyArray<{ value: Quality; label: string }> = [
    { value: 'auto', label: t('effects.auto') },
    { value: 'high', label: t('effects.high') },
    { value: 'low', label: t('effects.low') },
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
      <div className="settings-item">
        <span className="settings-label">{t('effects.cursor')}</span>
        <Segmented
          label={t('effects.cursor')}
          options={glowOptions}
          value={cursorGlow ? 'on' : 'off'}
          onChange={(value) => setCursorGlow(value === 'on')}
        />
      </div>
      <div className="settings-item">
        <span className="settings-label">{t('effects.label')}</span>
        <Segmented
          label={t('effects.label')}
          options={qualityOptions}
          value={quality}
          onChange={setQuality}
        />
        <span className="settings-hint">{t('effects.hint')}</span>
      </div>
    </div>
  );
}
