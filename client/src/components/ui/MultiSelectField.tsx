import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useDropUp } from '@/hooks/useDropUp';
import { cx } from '@/lib/cx';

type Option = { value: string; label: string };

type MultiSelectFieldProps = {
  label: string;
  options: ReadonlyArray<Option>;
  value: ReadonlyArray<string>;
  onChange: (value: string[]) => void;
  placeholder: string;
  searchable?: boolean;
  error?: string;
};

export function MultiSelectField({
  label,
  options,
  value,
  onChange,
  placeholder,
  searchable = false,
  error,
}: MultiSelectFieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState('');
  const dropUp = useDropUp(root, open);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle
      ? options.filter((option) => option.label.toLowerCase().includes(needle))
      : options;
  }, [options, query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    if (searchable) {
      search.current?.focus();
    }
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open, searchable]);

  useEffect(() => setActive(0), [query]);

  const toggle = (index: number) => {
    const option = visible[index];
    if (!option) {
      return;
    }
    onChange(
      value.includes(option.value)
        ? value.filter((item) => item !== option.value)
        : [...value, option.value],
    );
  };

  const close = () => {
    setOpen(false);
    button.current?.focus();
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

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (open) {
          setActive((index) => Math.min(visible.length - 1, index + 1));
        } else {
          setOpen(true);
        }
        return;
      case 'ArrowUp':
        event.preventDefault();
        setActive((index) => Math.max(0, index - 1));
        return;
      case 'Enter':
        event.preventDefault();
        if (open) {
          toggle(active);
        } else {
          setOpen(true);
        }
        return;
      case ' ':
        if (event.currentTarget === search.current) {
          return;
        }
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
          close();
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
        aria-invalid={error ? true : undefined}
        aria-activedescendant={open && !searchable ? `${id}-option-${active}` : undefined}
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
        <div className={cx('select-list', 'select-list-multi', dropUp && 'select-up')}>
          {searchable ? (
            <input
              ref={search}
              type="search"
              className="field-input select-search"
              placeholder={t('common.search')}
              aria-label={t('common.search')}
              aria-controls={`${id}-list`}
              aria-activedescendant={visible.length > 0 ? `${id}-option-${active}` : undefined}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleKeyDown}
            />
          ) : null}
          <ul
            id={`${id}-list`}
            role="listbox"
            aria-multiselectable="true"
            aria-labelledby={`${id}-label`}
            className="select-options"
          >
            {visible.length === 0 ? (
              <li className="select-empty" role="presentation">
                {t('common.nothingFound')}
              </li>
            ) : null}
            {visible.map((option, index) => {
              const checked = value.includes(option.value);
              return (
                <li
                  key={option.value}
                  id={`${id}-option-${index}`}
                  role="option"
                  aria-selected={checked}
                  data-index={index}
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
          </ul>
          {value.length > 0 ? (
            <div className="select-footer">
              <button
                type="button"
                className="chart-more"
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => onChange([])}
              >
                {t('common.clear')}
              </button>
              <button
                type="button"
                className="chart-more"
                onPointerDown={(event) => event.preventDefault()}
                onClick={close}
              >
                {t('common.done')}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      {error ? <span className="field-error">{error}</span> : null}
    </div>
  );
}
