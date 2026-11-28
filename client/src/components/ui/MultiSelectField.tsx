import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@/lib/cx';

type Option = { value: string; label: string };

type MultiSelectFieldProps = {
  label: string;
  options: ReadonlyArray<Option>;
  value: ReadonlyArray<string>;
  onChange: (value: string[]) => void;
  placeholder: string;
};

export function MultiSelectField({
  label,
  options,
  value,
  onChange,
  placeholder,
}: MultiSelectFieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!open) {
      return;
    }
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const toggle = (index: number) => {
    const option = options[index];
    if (!option) {
      return;
    }
    onChange(
      value.includes(option.value)
        ? value.filter((item) => item !== option.value)
        : [...value, option.value],
    );
  };

  const selectedLabels = options
    .filter((option) => value.includes(option.value))
    .map((option) => option.label);
  const summary =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length <= 2
        ? selectedLabels.join(', ')
        : t('common.selected', { count: selectedLabels.length });

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (open) {
          setActive((index) => Math.min(options.length - 1, index + 1));
        } else {
          setOpen(true);
        }
        return;
      case 'ArrowUp':
        event.preventDefault();
        setActive((index) => Math.max(0, index - 1));
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (open) {
          toggle(active);
        } else {
          setOpen(true);
        }
        return;
      case 'Escape':
        if (open) {
          event.preventDefault();
          setOpen(false);
        }
        return;
      case 'Tab':
        setOpen(false);
    }
  };

  return (
    <div className="field select" ref={root}>
      <span id={`${id}-label`}>{label}</span>
      <button
        ref={button}
        type="button"
        role="combobox"
        className="field-input select-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label`}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleKeyDown}
      >
        <span className={cx('select-value', value.length === 0 && 'select-placeholder')}>
          {summary}
        </span>
        {value.length > 0 ? <span className="select-count">{value.length}</span> : null}
        <span className="select-arrow" aria-hidden="true" />
      </button>
      {open ? (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-multiselectable="true"
          aria-labelledby={`${id}-label`}
          className="select-list"
        >
          {options.map((option, index) => {
            const checked = value.includes(option.value);
            return (
              <li
                key={option.value}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={checked}
                className={cx('select-option', 'select-check', index === active && 'is-active')}
                onPointerEnter={() => setActive(index)}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => toggle(index)}
              >
                <span className="check-box" aria-hidden="true" />
                {option.label}
              </li>
            );
          })}
          {value.length > 0 ? (
            <li className="select-footer" role="presentation">
              <button
                type="button"
                className="chart-more"
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange([]);
                  button.current?.focus();
                }}
              >
                {t('common.clear')}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
