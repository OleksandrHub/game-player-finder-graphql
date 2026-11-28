import { useQuery } from '@apollo/client/react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { GameOptionsDocument } from '@/api/sessions';
import { Button, Card, Segmented, SelectField, TextField } from '@/components/ui';
import type { FormatOption, WhenOption } from './useSessionsFilter';

type SessionFiltersProps = {
  format: FormatOption;
  onFormat: (value: FormatOption) => void;
  when: WhenOption;
  onWhen: (value: WhenOption) => void;
  gameId: string;
  onGame: (value: string) => void;
  cityText: string;
  onCity: (value: string) => void;
  isActive: boolean;
  onReset: () => void;
};

export function SessionFilters(props: SessionFiltersProps) {
  const { t } = useTranslation();
  const { data } = useQuery(GameOptionsDocument, { fetchPolicy: 'no-cache' });

  const gameOptions = useMemo(
    () => [
      { value: '', label: t('sessions.gameAll') },
      ...(data?.games.edges ?? [])
        .map((edge) => ({ value: edge.node.id, label: edge.node.title }))
        .sort((left, right) => left.label.localeCompare(right.label)),
    ],
    [data, t],
  );

  const formatOptions = useMemo(
    () => [
      { value: 'ALL' as const, label: t('games.typeAll') },
      { value: 'OFFLINE' as const, label: t('sessions.formatOffline') },
      { value: 'ONLINE' as const, label: t('sessions.formatOnline') },
    ],
    [t],
  );

  const whenOptions = useMemo(
    () => [
      { value: 'upcoming' as const, label: t('sessions.whenUpcoming') },
      { value: 'all' as const, label: t('sessions.whenAll') },
    ],
    [t],
  );

  return (
    <Card className="filters" role="search" aria-label={t('sessions.filters')}>
      <div className="filters-group">
        <span className="filters-caption">{t('sessions.formatLabel')}</span>
        <Segmented
          label={t('sessions.formatLabel')}
          options={formatOptions}
          value={props.format}
          onChange={props.onFormat}
        />
      </div>
      <SelectField
        label={t('sessions.gameLabel')}
        options={gameOptions}
        value={props.gameId}
        onChange={(event) => props.onGame(event.target.value)}
      />
      <div className="filters-search">
        <TextField
          label={t('sessions.cityLabel')}
          hint={t('sessions.cityHint')}
          autoComplete="off"
          value={props.cityText}
          onChange={(event) => props.onCity(event.target.value)}
        />
      </div>
      <div className="filters-group">
        <span className="filters-caption">{t('sessions.whenLabel')}</span>
        <Segmented
          label={t('sessions.whenLabel')}
          options={whenOptions}
          value={props.when}
          onChange={props.onWhen}
        />
      </div>
      <Button variant="ghost" onClick={props.onReset} disabled={!props.isActive}>
        {t('games.reset')}
      </Button>
    </Card>
  );
}
