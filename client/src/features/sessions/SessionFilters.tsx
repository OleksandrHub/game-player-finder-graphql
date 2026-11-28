import { useQuery } from '@apollo/client/react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SessionCitiesDocument } from '@/api/geo';
import { GameOptionsDocument } from '@/api/sessions';
import { Button, Card, MultiSelectField, Segmented } from '@/components/ui';
import type { FormatOption, WhenOption } from './useSessionsFilter';

type SessionFiltersProps = {
  format: FormatOption;
  onFormat: (value: FormatOption) => void;
  when: WhenOption;
  onWhen: (value: WhenOption) => void;
  gameIds: string[];
  onGames: (value: string[]) => void;
  cities: string[];
  onCities: (value: string[]) => void;
  activeCount: number;
  isActive: boolean;
  onReset: () => void;
};

export function SessionFilters(props: SessionFiltersProps) {
  const { t } = useTranslation();
  const { data } = useQuery(GameOptionsDocument);
  const { data: citiesData } = useQuery(SessionCitiesDocument);
  const [expanded, setExpanded] = useState(false);

  const cityOptions = useMemo(() => {
    const names = new Set([...(citiesData?.sessionCities ?? []), ...props.cities]);
    return [...names]
      .sort((left, right) => left.localeCompare(right, 'uk'))
      .map((city) => ({ value: city, label: city }));
  }, [citiesData, props.cities]);

  const gameOptions = useMemo(
    () =>
      (data?.games.edges ?? [])
        .map((edge) => ({ value: edge.node.id, label: edge.node.title }))
        .sort((left, right) => left.label.localeCompare(right.label)),
    [data],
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
    <Card
      className={expanded ? 'filters session-filters filters-expanded' : 'filters session-filters'}
      role="search"
      aria-label={t('sessions.filters')}
    >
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
          <span className="filters-caption">{t('sessions.formatLabel')}</span>
          <Segmented
            label={t('sessions.formatLabel')}
            options={formatOptions}
            value={props.format}
            onChange={props.onFormat}
          />
        </div>
        <MultiSelectField
          searchable
          label={t('sessions.gameLabel')}
          placeholder={t('sessions.gameAll')}
          options={gameOptions}
          value={props.gameIds}
          onChange={props.onGames}
        />
        <MultiSelectField
          searchable
          label={t('sessions.cityLabel')}
          placeholder={t('sessions.cityAll')}
          options={cityOptions}
          value={props.cities}
          onChange={props.onCities}
        />
        <div className="filters-group">
          <span className="filters-caption">{t('sessions.whenLabel')}</span>
          <Segmented
            label={t('sessions.whenLabel')}
            options={whenOptions}
            value={props.when}
            onChange={props.onWhen}
          />
        </div>
        <Button
          variant="ghost"
          className="filters-reset"
          onClick={props.onReset}
          disabled={!props.isActive}
        >
          {t('games.reset')}
        </Button>
      </div>
    </Card>
  );
}
