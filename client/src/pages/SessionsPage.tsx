import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SessionsDocument } from '@/api/sessions';
import { describeError } from '@/api/describeError';
import { routes } from '@/app/routes';
import { useToast } from '@/components/ToastProvider';
import { Button, ButtonLink, Card, ErrorState, Skeleton } from '@/components/ui';
import { SessionCard } from '@/features/sessions/SessionCard';
import { SessionFilters } from '@/features/sessions/SessionFilters';
import { useSessionActions } from '@/features/sessions/useSessionActions';
import { useSessionsFilter } from '@/features/sessions/useSessionsFilter';

const PAGE_SIZE = 8;

function SessionsSkeleton() {
  return (
    <div className="sessions-list" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <Card key={index} className="session-card">
          <Skeleton height={64} />
          <div className="session-main">
            <Skeleton height={22} width="60%" />
            <Skeleton height={14} width="40%" />
          </div>
          <Skeleton height={40} width={120} />
        </Card>
      ))}
    </div>
  );
}

export function SessionsPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const filters = useSessionsFilter();
  const actions = useSessionActions();
  const [loadingMore, setLoadingMore] = useState(false);

  const { data, previousData, loading, error, refetch, fetchMore } = useQuery(SessionsDocument, {
    variables: { filter: filters.filter, first: PAGE_SIZE },
    notifyOnNetworkStatusChange: true,
  });

  const connection = (data ?? previousData)?.sessions;
  const sessions = connection?.edges.map((edge) => edge.node) ?? [];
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
    content = <SessionsSkeleton />;
  } else if (!connection) {
    content = <ErrorState message={describeError(t, error)} onRetry={() => void refetch()} />;
  } else if (sessions.length === 0) {
    content = (
      <Card className="empty-state">
        <h2>{t('sessions.emptyTitle')}</h2>
        <p>{t('sessions.emptyText')}</p>
        <div className="profile-actions">
          {filters.isActive ? (
            <Button variant="secondary" onClick={filters.reset}>
              {t('games.reset')}
            </Button>
          ) : null}
          <ButtonLink to={routes.sessionNew}>{t('sessions.create')}</ButtonLink>
        </div>
      </Card>
    );
  } else {
    content = (
      <>
        <div className="sessions-list" aria-busy={refreshing || undefined}>
          {sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              busy={actions.busyId === session.id}
              onJoin={() => void actions.join(session.id)}
            />
          ))}
        </div>
        <div className="games-footer">
          <p className="games-count" aria-live="polite">
            {t('games.shown', { shown: sessions.length, total: connection.totalCount })}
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
        <h1>{t('pages.sessions')}</h1>
        <ButtonLink to={routes.sessionNew}>{t('sessions.create')}</ButtonLink>
      </div>
      <SessionFilters
        format={filters.format}
        onFormat={filters.setFormat}
        when={filters.when}
        onWhen={filters.setWhen}
        gameId={filters.gameId}
        onGame={filters.setGameId}
        cityText={filters.cityText}
        onCity={filters.setCityText}
        isActive={filters.isActive}
        onReset={filters.reset}
      />
      <div className={refreshing ? 'games-results is-refreshing' : 'games-results'}>{content}</div>
    </section>
  );
}
