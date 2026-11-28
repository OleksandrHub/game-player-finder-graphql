import { useId } from 'react';
import { cx } from '@/lib/cx';

const LEVELS = [1, 2, 3, 4, 5];

function Star({ filled }: { filled: number }) {
  const id = useId();
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
      <defs>
        <linearGradient id={id}>
          <stop offset={`${filled * 100}%`} stopColor="currentColor" />
          <stop offset={`${filled * 100}%`} stopColor="currentColor" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <path
        d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8z"
        fill={`url(#${id})`}
      />
    </svg>
  );
}

type StarsProps = { value: number; label: string; size?: 'sm' | 'md' };

export function Stars({ value, label, size = 'sm' }: StarsProps) {
  return (
    <span className={cx('stars', `stars-${size}`)} role="img" aria-label={label}>
      {LEVELS.map((level) => (
        <Star key={level} filled={Math.min(1, Math.max(0, value - level + 1))} />
      ))}
    </span>
  );
}

type StarInputProps = { value: number | null; onChange: (value: number) => void; label: string };

export function StarInput({ value, onChange, label }: StarInputProps) {
  return (
    <div className="star-input" role="radiogroup" aria-label={label}>
      {LEVELS.map((level) => (
        <button
          key={level}
          type="button"
          role="radio"
          aria-checked={value === level}
          aria-label={`${level} / 5`}
          className={cx('star-btn', value !== null && level <= value && 'is-on')}
          onClick={() => onChange(level)}
        >
          <Star filled={1} />
        </button>
      ))}
    </div>
  );
}
