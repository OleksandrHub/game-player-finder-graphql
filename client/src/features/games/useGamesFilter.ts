import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { GameFilter } from '@/gql/graphql';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

export type TypeOption = 'ALL' | 'BOARD' | 'VIDEO';

export const PLAYERS_MIN = 1;
export const PLAYERS_MAX = 10;
const SEARCH_DELAY = 300;

function parsePlayers(value: string | null, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= PLAYERS_MIN && parsed <= PLAYERS_MAX
    ? parsed
    : fallback;
}

export function useGamesFilter() {
  const [params, setParams] = useSearchParams();
  const [searchText, setSearchText] = useState(params.get('q') ?? '');
  const debouncedSearch = useDebouncedValue(searchText, SEARCH_DELAY);

  const rawType = params.get('type');
  const type: TypeOption = rawType === 'BOARD' || rawType === 'VIDEO' ? rawType : 'ALL';
  const genresParam = params.get('genres') ?? '';
  const genreIds = useMemo(() => genresParam.split(',').filter(Boolean), [genresParam]);
  const fromRaw = parsePlayers(params.get('from'), PLAYERS_MIN);
  const toRaw = parsePlayers(params.get('to'), PLAYERS_MAX);
  const players: [number, number] = [Math.min(fromRaw, toRaw), Math.max(fromRaw, toRaw)];
  const playersActive = players[0] !== PLAYERS_MIN || players[1] !== PLAYERS_MAX;
  const search = (params.get('q') ?? '').trim();

  const update = (changes: Record<string, string>) => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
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

  useEffect(() => {
    const next = debouncedSearch.trim();
    if (next !== (params.get('q') ?? '')) {
      update({ q: next });
    }
  }, [debouncedSearch]);

  const filter = useMemo<GameFilter>(() => {
    const value: GameFilter = {};
    if (type !== 'ALL') {
      value.type = type;
    }
    if (genreIds.length > 0) {
      value.genreIds = genreIds;
    }
    if (search) {
      value.search = search;
    }
    if (playersActive) {
      value.playersFrom = players[0];
      value.playersTo = players[1];
    }
    return value;
  }, [type, genreIds, search, playersActive, players[0], players[1]]);

  const activeCount =
    (type !== 'ALL' ? 1 : 0) + (genreIds.length > 0 ? 1 : 0) + (playersActive ? 1 : 0);

  return {
    filter,
    searchText,
    setSearchText,
    type,
    setType: (value: TypeOption) => update({ type: value === 'ALL' ? '' : value }),
    genreIds,
    setGenreIds: (value: string[]) => update({ genres: value.join(',') }),
    players,
    setPlayers: ([from, to]: [number, number]) =>
      update({
        from: from === PLAYERS_MIN && to === PLAYERS_MAX ? '' : String(from),
        to: from === PLAYERS_MIN && to === PLAYERS_MAX ? '' : String(to),
      }),
    activeCount,
    isActive: activeCount > 0 || searchText.trim() !== '',
    reset: () => {
      setSearchText('');
      setParams({}, { replace: true });
    },
  };
}
