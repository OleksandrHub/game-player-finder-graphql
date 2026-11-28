import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { SessionFilter } from '@/gql/graphql';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

export type FormatOption = 'ALL' | 'ONLINE' | 'OFFLINE';
export type WhenOption = 'upcoming' | 'all';

const CITY_DELAY = 350;

export function useSessionsFilter() {
  const [params, setParams] = useSearchParams();
  const [cityText, setCityText] = useState(params.get('city') ?? '');
  const debouncedCity = useDebouncedValue(cityText, CITY_DELAY);

  const rawFormat = params.get('format');
  const format: FormatOption =
    rawFormat === 'ONLINE' || rawFormat === 'OFFLINE' ? rawFormat : 'ALL';
  const when: WhenOption = params.get('when') === 'all' ? 'all' : 'upcoming';
  const gameId = params.get('game') ?? '';
  const city = (params.get('city') ?? '').trim();

  const setParam = (key: string, value: string) => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  };

  useEffect(() => {
    const next = debouncedCity.trim();
    if (next !== (params.get('city') ?? '')) {
      setParam('city', next);
    }
  }, [debouncedCity]);

  const filter = useMemo<SessionFilter>(() => {
    const value: SessionFilter = {};
    if (format !== 'ALL') {
      value.format = format;
    }
    if (gameId) {
      value.gameId = gameId;
    }
    if (city) {
      value.city = city;
    }
    if (when === 'all') {
      value.upcomingOnly = false;
    }
    return value;
  }, [format, gameId, city, when]);

  const isActive = Object.keys(filter).length > 0 || cityText.trim() !== '';

  return {
    filter,
    cityText,
    setCityText,
    format,
    setFormat: (value: FormatOption) => setParam('format', value === 'ALL' ? '' : value),
    when,
    setWhen: (value: WhenOption) => setParam('when', value === 'all' ? 'all' : ''),
    gameId,
    setGameId: (value: string) => setParam('game', value),
    isActive,
    reset: () => {
      setCityText('');
      setParams({}, { replace: true });
    },
  };
}
