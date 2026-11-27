type ChipProps = { children: string; onRemove?: () => void; removeLabel?: string };

export function Chip({ children, onRemove, removeLabel = 'Видалити' }: ChipProps) {
  return (
    <span className="chip">
      {children}
      {onRemove ? (
        <button type="button" className="chip-remove" aria-label={removeLabel} onClick={onRemove}>
          ×
        </button>
      ) : null}
    </span>
  );
}
