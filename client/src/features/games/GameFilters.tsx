import { useQuery } from '@apollo/client/react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GenresDocument } from '@/api/games';
import { Button, Card, MultiSelectField, RangeField, Segmented, TextField } from '@/components/ui';
import { PLAYERS_MAX, PLAYERS_MIN, type TypeOption } from './useGamesFilter';

type GameFiltersProps = {
  searchText: string;
  onSearch: (value: string) => void;
  type: TypeOption;
  onType: (value: TypeOption) => void;
  genreIds: string[];
  onGenres: (value: string[]) => void;
  players: [number, number];
  onPlayers: (value: [number, number]) => void;
  activeCount: number;
  isActive: boolean;
  onReset: () => void;
};

export function GameFilters(props: GameFiltersProps) {
  const { t } = useTranslation();
  const { data } = useQuery(GenresDocument);
  const [expanded, setExpanded] = useState(false);

  const typeOptions = useMemo(
    () => [
      { value: 'ALL' as const, label: t('games.typeAll') },
      { value: 'BOARD' as const, label: t('games.typeBoard') },
      { value: 'VIDEO' as const, label: t('games.typeVideo') },
    ],
    [t],
  );

  const genreOptions = useMemo(
    () => (data?.genres ?? []).map((genre) => ({ value: genre.id, label: genre.name })),
    [data],
  );

  const [from, to] = props.players;
  const playersDisplay =
    from === PLAYERS_MIN && to === PLAYERS_MAX
      ? t('games.playersAny')
      : from === to
        ? t('games.playersExact', { count: from })
        : t('games.playersRange', { from, to });

  return (
    <Card
      className={expanded ? 'filters filters-expanded' : 'filters'}
      role="search"
      aria-label={t('games.filters')}
    >
      <div className="filters-search">
        <TextField
          type="search"
          label={t('games.searchLabel')}
          placeholder={t('games.searchPlaceholder')}
          autoComplete="off"
          value={props.searchText}
          onChange={(event) => props.onSearch(event.target.value)}
        />
      </div>
      <Button
        variant="secondary"
        className="filters-toggle"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        {props.activeCount > 0
          ? t('games.filtersToggleCount', { count: props.activeCount })
          : t('games.filtersToggle')}
      </Button>
      <div className="filters-more">
        <div className="filters-group">
          <span className="filters-caption">{t('games.typeLabel')}</span>
          <Segmented
            label={t('games.typeLabel')}
            options={typeOptions}
            value={props.type}
            onChange={props.onType}
          />
        </div>
        <MultiSelectField
          label={t('games.genreLabel')}
          placeholder={t('games.genreAll')}
          options={genreOptions}
          value={props.genreIds}
          onChange={props.onGenres}
        />
        <RangeField
          label={t('games.playersLabel')}
          min={PLAYERS_MIN}
          max={PLAYERS_MAX}
          value={props.players}
          onChange={props.onPlayers}
          display={playersDisplay}
          fromLabel={t('games.playersFrom')}
          toLabel={t('games.playersTo')}
        />
        <Button variant="ghost" onClick={props.onReset} disabled={!props.isActive}>
          {t('games.reset')}
        </Button>
      </div>
    </Card>
  );
}
