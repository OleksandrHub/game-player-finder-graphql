import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/lib/format';

type Day = { weekday: number; sessionsCount: number; averageParticipants: number };

type WeekdayChartProps = { days: ReadonlyArray<Day> };

const MONDAY = Date.UTC(2024, 0, 1);
const DAY_MS = 86_400_000;

export function weekdayName(weekday: number, language: string, style: 'short' | 'long') {
  return new Intl.DateTimeFormat(language, { weekday: style, timeZone: 'UTC' }).format(
    new Date(MONDAY + (weekday - 1) * DAY_MS),
  );
}

export function WeekdayChart({ days }: WeekdayChartProps) {
  const { t, i18n } = useTranslation();
  const full = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const weekday = index + 1;
        return (
          days.find((day) => day.weekday === weekday) ?? {
            weekday,
            sessionsCount: 0,
            averageParticipants: 0,
          }
        );
      }),
    [days],
  );
  const top = Math.max(1, ...full.map((day) => day.sessionsCount));

  return (
    <div className="week-chart">
      <div className="week-grid" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      {full.map((day) => {
        const detail = t('analytics.weekdayDetail', {
          day: weekdayName(day.weekday, i18n.language, 'long'),
          count: day.sessionsCount,
          avg: formatNumber(day.averageParticipants, i18n.language),
        });
        return (
          <div key={day.weekday} className="week-col" tabIndex={0} aria-label={detail}>
            <span className="week-value">{day.sessionsCount}</span>
            <span className="week-bar-area">
              <span
                className="week-bar"
                style={{ height: `${(day.sessionsCount / top) * 100}%` }}
              />
            </span>
            <span className="week-label">{weekdayName(day.weekday, i18n.language, 'short')}</span>
            <span className="chart-tip" role="tooltip">
              {detail}
            </span>
          </div>
        );
      })}
    </div>
  );
}
