import { useLayoutEffect, useRef, useState } from 'react';
import { cx } from '@/lib/cx';

type SegmentedProps<T extends string> = {
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  label: string;
  compact?: boolean;
};

type Box = { left: number; width: number };

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  compact = false,
}: SegmentedProps<T>) {
  const container = useRef<HTMLDivElement>(null);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const [box, setBox] = useState<Box | null>(null);
  const activeIndex = options.findIndex((option) => option.value === value);
  const signature = options.map((option) => option.label).join('|');

  useLayoutEffect(() => {
    const update = () => {
      const button = buttons.current[activeIndex];
      if (!button) {
        setBox(null);
        return;
      }
      setBox((current) =>
        current && current.left === button.offsetLeft && current.width === button.offsetWidth
          ? current
          : { left: button.offsetLeft, width: button.offsetWidth },
      );
    };
    update();
    const element = container.current;
    if (!element || !('ResizeObserver' in window)) {
      return;
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [activeIndex, signature]);

  return (
    <div
      ref={container}
      role="radiogroup"
      aria-label={label}
      className={cx('seg', compact && 'seg-compact', box && 'seg-animated')}
    >
      {box ? (
        <span
          className="seg-indicator"
          aria-hidden="true"
          style={{ width: box.width, transform: `translateX(${box.left}px)` }}
        />
      ) : null}
      {options.map((option, index) => (
        <button
          key={option.value}
          ref={(element) => {
            buttons.current[index] = element;
          }}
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
