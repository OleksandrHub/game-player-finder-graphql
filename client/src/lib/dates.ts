import type { TFunction } from 'i18next';

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function dayLabel(value: string, language: string, t: TFunction): string {
  const date = new Date(value);
  const today = new Date();
  const shift = (days: number) => {
    const copy = new Date(today);
    copy.setDate(today.getDate() + days);
    return dayKey(copy);
  };
  const key = dayKey(date);
  const formatted = new Intl.DateTimeFormat(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  if (key === shift(0)) {
    return `${t('dates.today')} · ${formatted}`;
  }
  if (key === shift(1)) {
    return `${t('dates.tomorrow')} · ${formatted}`;
  }
  if (key === shift(-1)) {
    return `${t('dates.yesterday')} · ${formatted}`;
  }
  return formatted;
}

export function groupByDay<T extends { startsAt: string }>(items: ReadonlyArray<T>) {
  const groups: { key: string; startsAt: string; items: T[] }[] = [];
  for (const item of items) {
    const key = dayKey(new Date(item.startsAt));
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.items.push(item);
    } else {
      groups.push({ key, startsAt: item.startsAt, items: [item] });
    }
  }
  return groups;
}
