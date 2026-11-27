import { cx } from '@/lib/cx';

type SegmentedProps<T extends string> = {
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  label: string;
  compact?: boolean;
};

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  compact = false,
}: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('seg', compact && 'seg-compact')}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          className="seg-btn"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
