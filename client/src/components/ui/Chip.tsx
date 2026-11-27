import { useTranslation } from 'react-i18next';

type ChipProps = { children: string; onRemove?: () => void; removeLabel?: string };

export function Chip({ children, onRemove, removeLabel }: ChipProps) {
  const { t } = useTranslation();
  return (
    <span className="chip">
      {children}
      {onRemove ? (
        <button
          type="button"
          className="chip-remove"
          aria-label={removeLabel ?? t('common.remove')}
          onClick={onRemove}
        >
          ×
        </button>
      ) : null}
    </span>
  );
}
