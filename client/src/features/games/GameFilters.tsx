import { useQuery } from '@apollo/client/react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { GenresDocument } from '@/api/games';
import { Button, Card, Segmented, SelectField, TextField } from '@/components/ui';
import type { TypeOption } from './useGamesFilter';

type GameFiltersProps = {
  searchText: string;
  onSearch: (value: string) => void;
  type: TypeOption;
  onType: (value: TypeOption) => void;
  genreId: string;
  onGenre: (value: string) => void;
  players: number | undefined;
  onPlayers: (value: string) => void;
  maxPlayersFilter: number;
  isActive: boolean;
  onReset: () => void;
};

export function GameFilters(props: GameFiltersProps) {
  const { t } = useTranslation();
  const { data } = useQuery(GenresDocument);

  const typeOptions = useMemo(
    () => [
      { value: 'ALL' as const, label: t('games.typeAll') },
      { value: 'BOARD' as const, label: t('games.typeBoard') },
      { value: 'VIDEO' as const, label: t('games.typeVideo') },
    ],
    [t],
  );

  const genreOptions = useMemo(
    () => [
      { value: '', label: t('games.genreAll') },
      ...(data?.genres ?? []).map((genre) => ({ value: genre.id, label: genre.name })),
    ],
    [data, t],
  );

  const playerOptions = useMemo(
    () => [
      { value: '', label: t('games.playersAny') },
      ...Array.from({ length: props.maxPlayersFilter }, (_, index) => ({
        value: String(index + 1),
        label: String(index + 1),
      })),
    ],
    [props.maxPlayersFilter, t],
  );

  return (
    <Card className="filters" role="search" aria-label={t('games.filters')}>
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
      <div className="filters-group">
        <span className="filters-caption">{t('games.typeLabel')}</span>
        <Segmented
          label={t('games.typeLabel')}
          options={typeOptions}
          value={props.type}
          onChange={props.onType}
        />
      </div>
      <SelectField
        label={t('games.genreLabel')}
        options={genreOptions}
        value={props.genreId}
        onChange={(event) => props.onGenre(event.target.value)}
      />
      <SelectField
        label={t('games.playersLabel')}
        options={playerOptions}
        value={props.players ? String(props.players) : ''}
        onChange={(event) => props.onPlayers(event.target.value)}
      />
      <Button variant="ghost" onClick={props.onReset} disabled={!props.isActive}>
        {t('games.reset')}
      </Button>
    </Card>
  );
}
