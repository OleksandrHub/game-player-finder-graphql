import { cx } from '@/lib/cx';

type InterestScaleProps = {
  value: number | null;
  onChange?: (value: number) => void;
  label: string;
  size?: 'md' | 'sm';
};

const levels = [1, 2, 3, 4, 5];

export function InterestScale({ value, onChange, label, size = 'md' }: InterestScaleProps) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('scale', size === 'sm' && 'scale-sm')}>
      {levels.map((level) => (
        <button
          key={level}
          type="button"
          role="radio"
          aria-checked={value === level}
          aria-label={`${level} / 5`}
          className="scale-btn"
          onClick={() => onChange?.(level)}
        >
          {level}
        </button>
      ))}
    </div>
  );
}
