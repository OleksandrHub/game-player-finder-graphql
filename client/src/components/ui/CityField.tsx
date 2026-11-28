import { useQuery } from '@apollo/client/react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { CitySuggestionsDocument } from '@/api/geo';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDropUp } from '@/hooks/useDropUp';
import { cx } from '@/lib/cx';

type CityFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
};

const MIN_QUERY = 2;
const DELAY = 350;

export function CityField({ label, value, onChange, hint, error }: CityFieldProps) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const query = useDebouncedValue(value.trim(), DELAY);
  const { data, loading } = useQuery(CitySuggestionsDocument, {
    variables: { query, language: i18n.language },
    skip: !open || query.length < MIN_QUERY,
  });

  const suggestions = (data?.citySuggestions ?? []).filter(
    (city) => city.name.toLowerCase() !== value.trim().toLowerCase(),
  );
  const dropUp = useDropUp(root, open);
  const show = open && value.trim().length >= MIN_QUERY && (suggestions.length > 0 || loading);

  const choose = (name: string) => {
    onChange(name);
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
    } else if (event.key === 'Enter' && show && suggestions[active]) {
      event.preventDefault();
      choose(suggestions[active].name);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="field select" ref={root}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="field-input"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={show}
        aria-controls={`${id}-list`}
        aria-activedescendant={show && suggestions[active] ? `${id}-option-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        placeholder={t('city.placeholder')}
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
        <ul id={`${id}-list`} role="listbox" className={cx('select-list', dropUp && 'select-up')}>
          {suggestions.length === 0 ? (
            <li className="select-empty" role="presentation">
              {t('city.searching')}
            </li>
          ) : null}
          {suggestions.map((city, index) => (
            <li
              key={`${city.name}-${city.countryCode ?? ''}-${index}`}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={index === active}
              className={cx('select-option', 'city-option', index === active && 'is-active')}
              onPointerEnter={() => setActive(index)}
              onPointerDown={(event) => {
                event.preventDefault();
                choose(city.name);
              }}
            >
              <span>{city.name}</span>
              {city.country ? <small>{city.country}</small> : null}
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
