import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GamesDocument } from '@/api/games';
import { describeError } from '@/api/describeError';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { Button, ButtonLink, Card, ErrorState, Skeleton } from '@/components/ui';
import { GameCard } from '@/features/games/GameCard';
import { GameFilters } from '@/features/games/GameFilters';
import { useGamesFilter } from '@/features/games/useGamesFilter';
import { usePreferences } from '@/features/games/usePreferences';

const PAGE_SIZE = 8;

function GamesSkeleton() {
  return (
    <div className="games-grid" aria-hidden="true">
      {Array.from({ length: PAGE_SIZE }, (_, index) => (
        <Card key={index} className="game-card">
          <Skeleton height={120} />
          <div className="game-card-body">
            <Skeleton height={22} width="70%" />
            <Skeleton height={14} width="50%" />
            <Skeleton height={28} />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function GamesPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const filters = useGamesFilter();
  const preferences = usePreferences();
  const { status } = useAuth();
  const [loadingMore, setLoadingMore] = useState(false);

  const { data, previousData, loading, error, refetch, fetchMore } = useQuery(GamesDocument, {
    variables: { filter: filters.filter, first: PAGE_SIZE },
    notifyOnNetworkStatusChange: true,
  });

  const connection = (data ?? previousData)?.games;
  const games = connection?.edges.map((edge) => edge.node) ?? [];
  const refreshing = loading && !loadingMore && connection !== undefined;

  const loadMore = async () => {
    if (!connection?.pageInfo.endCursor) {
      return;
    }
    setLoadingMore(true);
    try {
      await fetchMore({ variables: { after: connection.pageInfo.endCursor } });
    } catch (fetchError) {
      toast.error(describeError(t, fetchError));
    } finally {
      setLoadingMore(false);
    }
  };

  let content;
  if (!connection && loading) {
    content = <GamesSkeleton />;
  } else if (!connection) {
    content = <ErrorState message={describeError(t, error)} onRetry={() => void refetch()} />;
  } else if (games.length === 0) {
    content = (
      <Card className="empty-state">
        <h2>{t('games.emptyTitle')}</h2>
        <p>{t('games.emptyText')}</p>
        {filters.isActive ? (
          <Button variant="secondary" onClick={filters.reset}>
            {t('games.reset')}
          </Button>
        ) : null}
      </Card>
    );
  } else {
    content = (
      <>
        <div className="games-grid" aria-busy={refreshing || undefined}>
          {games.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              level={preferences.levelOf(game.id)}
              busy={preferences.pending.has(game.id)}
              onChoose={(level) => void preferences.choose(game.id, level)}
            />
          ))}
        </div>
        <div className="games-footer">
          <p className="games-count" aria-live="polite">
            {t('games.shown', { shown: games.length, total: connection.totalCount })}
          </p>
          {connection.pageInfo.hasNextPage ? (
            <Button variant="secondary" onClick={() => void loadMore()} disabled={loadingMore}>
              {loadingMore ? t('games.loadingMore') : t('games.showMore')}
            </Button>
          ) : null}
        </div>
      </>
    );
  }

  return (
    <section className="page">
      <div className="page-head">
        <h1>{t('pages.games')}</h1>
        {status === 'authenticated' ? (
          <ButtonLink to={routes.import} variant="secondary">
            {t('pages.import')}
          </ButtonLink>
        ) : null}
      </div>
      <GameFilters
        searchText={filters.searchText}
        onSearch={filters.setSearchText}
        type={filters.type}
        onType={filters.setType}
        genreId={filters.genreId}
        onGenre={filters.setGenreId}
        players={filters.players}
        onPlayers={filters.setPlayers}
        maxPlayersFilter={filters.maxPlayersFilter}
        isActive={filters.isActive}
        onReset={filters.reset}
      />
      <div className={refreshing ? 'games-results is-refreshing' : 'games-results'}>{content}</div>
    </section>
  );
}
