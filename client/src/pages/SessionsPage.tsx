import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { SessionsDocument } from '@/api/sessions';
import { describeError } from '@/api/describeError';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { Button, ButtonLink, Card, ErrorState, Segmented, Skeleton } from '@/components/ui';
import { MySessions } from '@/features/sessions/MySessions';
import { SessionGroups } from '@/features/sessions/SessionGroups';
import { SessionCard } from '@/features/sessions/SessionCard';
import { SessionFilters } from '@/features/sessions/SessionFilters';
import { useSessionActions } from '@/features/sessions/useSessionActions';
import { useSessionsFilter } from '@/features/sessions/useSessionsFilter';

const PAGE_SIZE = 10;

type Tab = 'all' | 'mine' | 'past';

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
  const { status } = useAuth();
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab');
  const tab: Tab =
    status === 'authenticated' && (rawTab === 'mine' || rawTab === 'past') ? rawTab : 'all';
  const setTab = (value: Tab) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value === 'all') {
          next.delete('tab');
        } else {
          next.set('tab', value);
        }
        return next;
      },
      { replace: true },
    );
  const actions = useSessionActions();
  const [loadingMore, setLoadingMore] = useState(false);

  const { data, previousData, loading, error, refetch, fetchMore } = useQuery(SessionsDocument, {
    variables: { filter: filters.filter, first: PAGE_SIZE },
    skip: tab !== 'all',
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
        <div aria-busy={refreshing || undefined}>
          <SessionGroups
            sessions={sessions}
            render={(session) => (
              <SessionCard
                key={session.id}
                session={session}
                busy={actions.busyId === session.id}
                onJoin={() => void actions.join(session.id)}
              />
            )}
          />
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
      {status === 'authenticated' ? (
        <Segmented
          label={t('sessions.tabsLabel')}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'all', label: t('sessions.tabAll') },
            { value: 'mine', label: t('sessions.tabMine') },
            { value: 'past', label: t('sessions.tabPast') },
          ]}
        />
      ) : null}
      {tab === 'all' ? (
        <SessionFilters
          format={filters.format}
          onFormat={filters.setFormat}
          when={filters.when}
          onWhen={filters.setWhen}
          gameIds={filters.gameIds}
          onGames={filters.setGameIds}
          cities={filters.cities}
          onCities={filters.setCities}
          activeCount={filters.activeCount}
          isActive={filters.isActive}
          onReset={filters.reset}
        />
      ) : null}
      {tab === 'all' ? (
        <div className={refreshing ? 'games-results is-refreshing' : 'games-results'}>
          {content}
        </div>
      ) : (
        <MySessions mode={tab === 'mine' ? 'upcoming' : 'past'} />
      )}
    </section>
  );
}
