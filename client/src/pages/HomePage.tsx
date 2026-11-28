import { useQuery } from '@apollo/client/react';
import { lazy, Suspense, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { HomeDocument } from '@/api/home';
import { describeError } from '@/api/describeError';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { ButtonLink, Card, ErrorState, Skeleton } from '@/components/ui';
import type { GraphPlayer } from '@/features/graph/layout';
import { isWebGLAvailable } from '@/features/graph/webgl';
import { SessionCard } from '@/features/sessions/SessionCard';
import { useSessionActions } from '@/features/sessions/useSessionActions';
import { formatPercent } from '@/lib/format';

const SimilarityGraph = lazy(() => import('@/features/graph/SimilarityGraph'));

function GraphSkeleton() {
  return <Skeleton height="100%" className="graph-skeleton" />;
}

export function HomePage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const actions = useSessionActions();
  const { data, loading, error, refetch } = useQuery(HomeDocument);
  const webgl = useMemo(() => isWebGLAvailable(), []);

  const players = useMemo<GraphPlayer[]>(
    () =>
      (data?.similarPlayers ?? []).map((item) => ({
        id: item.user.id,
        nickname: item.user.nickname,
        city: item.user.city,
        score: item.score,
        sharedCount: item.sharedGames.length,
      })),
    [data],
  );

  let content;
  if (!data && loading) {
    content = (
      <div className="home-grid" aria-hidden="true">
        <Card className="graph-card">
          <div className="graph-stage">
            <GraphSkeleton />
          </div>
        </Card>
        <Card>
          <Skeleton height={22} width="50%" />
          <Skeleton height={48} />
          <Skeleton height={48} />
        </Card>
      </div>
    );
  } else if (!data) {
    content = <ErrorState message={describeError(t, error)} onRetry={() => void refetch()} />;
  } else if (players.length === 0) {
    content = (
      <Card className="empty-state">
        <h2>{t('home.emptyTitle')}</h2>
        <p>{t('home.emptyText')}</p>
        <ButtonLink to={routes.games}>{t('home.emptyAction')}</ButtonLink>
      </Card>
    );
  } else {
    content = (
      <div className="home-grid">
        <Card className="graph-card">
          <div className="graph-head">
            <h2>{t('home.graphTitle')}</h2>
            <p className="profile-meta">{t('home.graphHint')}</p>
          </div>
          <div className="graph-stage">
            {webgl ? (
              <Suspense fallback={<GraphSkeleton />}>
                <SimilarityGraph me={user?.nickname ?? ''} players={players} />
              </Suspense>
            ) : (
              <p className="graph-fallback">{t('home.noWebgl')}</p>
            )}
          </div>
        </Card>
        <div className="home-side">
          <Card>
            <h2 className="block-title">{t('home.similarTitle')}</h2>
            <ol className="similar-list">
              {players.map((player) => (
                <li key={player.id}>
                  <Link className="similar-item" to={`/players/${player.id}`}>
                    <span className="avatar" aria-hidden="true">
                      {player.nickname.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="similar-name">
                      {player.nickname}
                      <small>
                        {t('home.shared', { total: player.sharedCount })}
                        {player.city ? ` · ${player.city}` : ''}
                      </small>
                    </span>
                    <span className="similar-score">
                      {formatPercent(player.score, i18n.language)}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </Card>
        </div>
        <div className="home-wide">
          <h2 className="block-title">{t('home.sessionsTitle')}</h2>
          {data.recommendedSessions.length === 0 ? (
            <Card>
              <p className="profile-meta">{t('home.sessionsEmpty')}</p>
            </Card>
          ) : (
            <div className="sessions-list">
              {data.recommendedSessions.map((item) => (
                <SessionCard
                  key={item.session.id}
                  session={item.session}
                  match={formatPercent(item.score, i18n.language)}
                  busy={actions.busyId === item.session.id}
                  onJoin={() => void actions.join(item.session.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <section className="page">
      <h1>{t('pages.home')}</h1>
      {content}
    </section>
  );
}
