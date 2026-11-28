import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { cities } from '@/lib/cities';
import { cx } from '@/lib/cx';

type CityFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
};

const MAX_SUGGESTIONS = 8;

export function CityField({ label, value, onChange, hint, error }: CityFieldProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const suggestions = useMemo(() => {
    const needle = value.trim().toLowerCase();
    const matches = needle
      ? cities.filter(
          (city) => city.toLowerCase().includes(needle) && city.toLowerCase() !== needle,
        )
      : cities;
    return [...matches]
      .sort(
        (left, right) =>
          Number(right.toLowerCase().startsWith(needle)) -
          Number(left.toLowerCase().startsWith(needle)),
      )
      .slice(0, MAX_SUGGESTIONS);
  }, [value]);

  const show = open && suggestions.length > 0;

  const choose = (city: string) => {
    onChange(city);
    setOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(suggestions.length - 1, index + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    } else if (event.key === 'Enter' && show) {
      event.preventDefault();
      choose(suggestions[active]!);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="field select">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="field-input"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={show}
        aria-controls={`${id}-list`}
        aria-activedescendant={show ? `${id}-option-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
      />
      {show ? (
        <ul id={`${id}-list`} role="listbox" className="select-list">
          {suggestions.map((city, index) => (
            <li
              key={city}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={index === active}
              className={cx('select-option', index === active && 'is-active')}
              onPointerEnter={() => setActive(index)}
              onPointerDown={(event) => {
                event.preventDefault();
                choose(city);
              }}
            >
              {city}
            </li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <span id={`${id}-error`} className="field-error">
          {error}
        </span>
      ) : hint ? (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
