import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useDropUp } from '@/hooks/useDropUp';
import { cx } from '@/lib/cx';

type Option = { value: string; label: string };

type SelectFieldProps = {
  label: string;
  options: ReadonlyArray<Option>;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
};

export function SelectField({
  label,
  options,
  value,
  onChange,
  error,
  disabled,
}: SelectFieldProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const dropUp = useDropUp(root, open);

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const selected = options[selectedIndex];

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

  useEffect(() => {
    if (open) {
      list.current
        ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
        ?.scrollIntoView({ block: 'nearest' });
    }
  }, [open, active]);

  const show = () => {
    setActive(selectedIndex);
    setOpen(true);
  };

  const choose = (index: number) => {
    const option = options[index];
    if (option) {
      onChange(option.value);
    }
    setOpen(false);
    button.current?.focus();
  };

  const findByLetter = (letter: string): number => {
    const start = (open ? active : selectedIndex) + 1;
    for (let offset = 0; offset < options.length; offset += 1) {
      const index = (start + offset) % options.length;
      if (options[index]?.label.toLowerCase().startsWith(letter)) {
        return index;
      }
    }
    return -1;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (open) {
          setActive((index) => Math.min(last, index + 1));
        } else {
          show();
        }
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (open) {
          setActive((index) => Math.max(0, index - 1));
        } else {
          show();
        }
        return;
      case 'Home':
        if (open) {
          event.preventDefault();
          setActive(0);
        }
        return;
      case 'End':
        if (open) {
          event.preventDefault();
          setActive(last);
        }
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (open) {
          choose(active);
        } else {
          show();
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
        return;
      default:
        if (event.key.length === 1) {
          const found = findByLetter(event.key.toLowerCase());
          if (found >= 0) {
            if (open) {
              setActive(found);
            } else {
              onChange(options[found]!.value);
            }
          }
        }
    }
  };

  return (
    <div className="field select" ref={root}>
      <span id={`${id}-label`}>{label}</span>
      <button
        ref={button}
        type="button"
        id={`${id}-button`}
        role="combobox"
        className="field-input select-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label`}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={handleKeyDown}
      >
        <span className="select-value">{selected?.label}</span>
        <span className="select-arrow" aria-hidden="true" />
      </button>
      {open ? (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-labelledby={`${id}-label`}
          className={cx('select-list', dropUp && 'select-up')}
        >
          {options.map((option, index) => (
            <li
              key={option.value || 'empty'}
              id={`${id}-option-${index}`}
              role="option"
              data-index={index}
              aria-selected={option.value === value}
              className={cx('select-option', index === active && 'is-active')}
              onPointerEnter={() => setActive(index)}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <span id={`${id}-error`} className="field-error">
          {error}
        </span>
      ) : null}
    </div>
  );
}
