import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { SessionFilter } from '@/gql/graphql';

export type FormatOption = 'ALL' | 'ONLINE' | 'OFFLINE';
export type WhenOption = 'upcoming' | 'all';

function list(value: string | null): string[] {
  return (value ?? '').split(',').filter(Boolean);
}

export function useSessionsFilter() {
  const [params, setParams] = useSearchParams();

  const rawFormat = params.get('format');
  const format: FormatOption =
    rawFormat === 'ONLINE' || rawFormat === 'OFFLINE' ? rawFormat : 'ALL';
  const when: WhenOption = params.get('when') === 'all' ? 'all' : 'upcoming';
  const gamesParam = params.get('games') ?? params.get('game') ?? '';
  const citiesParam = params.get('cities') ?? '';
  const gameIds = useMemo(() => list(gamesParam), [gamesParam]);
  const cities = useMemo(() => list(citiesParam), [citiesParam]);

  const update = (changes: Record<string, string>) => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete('game');
        for (const [key, value] of Object.entries(changes)) {
          if (value) {
            next.set(key, value);
          } else {
            next.delete(key);
          }
        }
        return next;
      },
      { replace: true },
    );
  };

  const filter = useMemo<SessionFilter>(() => {
    const value: SessionFilter = {};
    if (format !== 'ALL') {
      value.format = format;
    }
    if (gameIds.length > 0) {
      value.gameIds = gameIds;
    }
    if (cities.length > 0) {
      value.cities = cities;
    }
    if (when === 'all') {
      value.upcomingOnly = false;
    }
    return value;
  }, [format, gameIds, cities, when]);

  const activeCount =
    (format !== 'ALL' ? 1 : 0) +
    (gameIds.length > 0 ? 1 : 0) +
    (cities.length > 0 ? 1 : 0) +
    (when === 'all' ? 1 : 0);

  return {
    filter,
    format,
    setFormat: (value: FormatOption) => update({ format: value === 'ALL' ? '' : value }),
    when,
    setWhen: (value: WhenOption) => update({ when: value === 'all' ? 'all' : '' }),
    gameIds,
    setGameIds: (value: string[]) => update({ games: value.join(',') }),
    cities,
    setCities: (value: string[]) => update({ cities: value.join(',') }),
    activeCount,
    isActive: activeCount > 0,
    reset: () =>
      setParams(
        (previous) => {
          const next = new URLSearchParams();
          const tab = previous.get('tab');
          if (tab) {
            next.set('tab', tab);
          }
          return next;
        },
        { replace: true },
      ),
  };
}
