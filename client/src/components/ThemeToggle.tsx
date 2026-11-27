import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';

export function ThemeToggle() {
  const { t } = useTranslation();
  const { resolved, setMode } = useTheme();
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={t('theme.toggle')}
      onClick={() => setMode(resolved === 'dark' ? 'light' : 'dark')}
    >
      {resolved === 'dark' ? '☾' : '☀'}
    </button>
  );
}
