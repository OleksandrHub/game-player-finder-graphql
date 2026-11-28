import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { GameFilter } from '@/gql/graphql';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

export type TypeOption = 'ALL' | 'BOARD' | 'VIDEO';

const SEARCH_DELAY = 300;
const MAX_PLAYERS_FILTER = 10;

function parsePlayers(value: string | null): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= MAX_PLAYERS_FILTER
    ? parsed
    : undefined;
}

export function useGamesFilter() {
  const [params, setParams] = useSearchParams();
  const [searchText, setSearchText] = useState(params.get('q') ?? '');
  const debouncedSearch = useDebouncedValue(searchText, SEARCH_DELAY);

  const rawType = params.get('type');
  const type: TypeOption = rawType === 'BOARD' || rawType === 'VIDEO' ? rawType : 'ALL';
  const genreId = params.get('genre') ?? '';
  const players = parsePlayers(params.get('players'));
  const search = (params.get('q') ?? '').trim();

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
    const next = debouncedSearch.trim();
    if (next !== (params.get('q') ?? '')) {
      setParam('q', next);
    }
  }, [debouncedSearch]);

  const filter = useMemo<GameFilter>(() => {
    const value: GameFilter = {};
    if (type !== 'ALL') {
      value.type = type;
    }
    if (genreId) {
      value.genreId = genreId;
    }
    if (search) {
      value.search = search;
    }
    if (players) {
      value.players = players;
    }
    return value;
  }, [type, genreId, search, players]);

  const isActive = Object.keys(filter).length > 0 || searchText.trim() !== '';

  const reset = () => {
    setSearchText('');
    setParams({}, { replace: true });
  };

  return {
    filter,
    searchText,
    setSearchText,
    type,
    setType: (value: TypeOption) => setParam('type', value === 'ALL' ? '' : value),
    genreId,
    setGenreId: (value: string) => setParam('genre', value),
    players,
    setPlayers: (value: string) => setParam('players', value),
    isActive,
    reset,
    maxPlayersFilter: MAX_PLAYERS_FILTER,
  };
}
