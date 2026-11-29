import { useQuery } from '@apollo/client/react';
import { lazy, Suspense, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { HomeDocument } from '@/api/home';
import { GuestHome } from '@/features/home/GuestHome';
import { describeError } from '@/api/describeError';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import {
  ButtonLink,
  Card,
  Chip,
  ErrorState,
  ProgressBar,
  Segmented,
  Skeleton,
} from '@/components/ui';
import type { GraphPlayer } from '@/features/graph/layout';
import { PlayerCard } from '@/features/graph/PlayerCard';
import { isWebGLAvailable } from '@/features/graph/webgl';
import { SessionCard } from '@/features/sessions/SessionCard';
import { useSessionActions } from '@/features/sessions/useSessionActions';
import { formatPercent } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';

type View = 'graph' | 'list';

const VIEW_KEY = 'gpf.view';
const NARROW_WIDTH = 700;

function initialView(webgl: boolean): View {
  if (!webgl) {
    return 'list';
  }
  try {
    const stored = localStorage.getItem(VIEW_KEY);
    if (stored === 'graph' || stored === 'list') {
      return stored;
    }
  } catch {
    return 'graph';
  }
  return window.innerWidth < NARROW_WIDTH ? 'list' : 'graph';
}

const SimilarityGraph = lazy(() => import('@/features/graph/SimilarityGraph'));

function GraphSkeleton() {
  return <Skeleton height="100%" className="graph-skeleton" />;
}

function ForMe() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const actions = useSessionActions();
  const { data, loading, error, refetch } = useQuery(HomeDocument);
  const webgl = useMemo(() => isWebGLAvailable(), []);
  const { fx, quality } = useTheme();
  const [view, setViewState] = useState<View>(() => initialView(webgl));
  const [degraded, setDegraded] = useState(false);
  const autoDegraded = quality === 'auto' && degraded;
  const low = fx === 'low' || autoDegraded;

  const setView = (value: View) => {
    setViewState(value);
    try {
      localStorage.setItem(VIEW_KEY, value);
    } catch {
      return;
    }
  };
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [listId, setListId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const highlighted = useMemo(() => {
    const ids = new Set<string>();
    for (const id of [hoveredId, listId, selectedId]) {
      if (id) {
        ids.add(id);
      }
    }
    return ids;
  }, [hoveredId, listId, selectedId]);

  const players = useMemo<GraphPlayer[]>(
    () =>
      (data?.similarPlayers ?? []).map((item) => ({
        id: item.user.id,
        nickname: item.user.nickname,
        city: item.user.city,
        score: item.score,
        sharedCount: item.sharedGames.length,
        sharedTitles: item.sharedGames.map((game) => game.title),
      })),
    [data],
  );

  const cardId = hoveredId ?? listId ?? selectedId;
  const cardPlayer = players.find((player) => player.id === cardId) ?? null;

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
        <div className="profile-actions">
          <ButtonLink to={routes.games}>{t('home.emptyAction')}</ButtonLink>
          <ButtonLink to={routes.import} variant="secondary">
            {t('pages.import')}
          </ButtonLink>
        </div>
      </Card>
    );
  } else {
    content = (
      <div className={view === 'list' ? 'home-grid home-grid-list' : 'home-grid'}>
        <Card className="graph-card">
          <div className="graph-head">
            <div className="graph-head-text">
              <h2>{t('home.graphTitle')}</h2>
              <p className="profile-meta">
                {view === 'graph' ? t('home.graphHint') : t('home.listHint')}
              </p>
              {view === 'graph' && autoDegraded && fx !== 'low' ? (
                <p className="graph-notice">{t('home.degraded')}</p>
              ) : null}
            </div>
            {webgl ? (
              <Segmented
                compact
                label={t('home.viewLabel')}
                value={view}
                onChange={setView}
                options={[
                  { value: 'graph', label: t('home.view3d') },
                  { value: 'list', label: t('home.viewList') },
                ]}
              />
            ) : null}
          </div>
          <div className={view === 'graph' ? 'graph-stage' : 'graph-stage graph-stage-list'}>
            {view === 'list' ? (
              <ol className="rank-list">
                {players.map((player) => (
                  <li key={player.id}>
                    <Link className="rank-item" to={`/players/${player.id}`}>
                      <span className="avatar" aria-hidden="true">
                        {player.nickname.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="rank-info">
                        <span className="rank-name">{player.nickname}</span>
                        <small>
                          {t('home.shared', { total: player.sharedCount })}
                          {player.city ? ` · ${player.city}` : ''}
                        </small>
                      </span>
                      <span className="rank-games">
                        {player.sharedTitles.slice(0, 3).map((title) => (
                          <Chip key={title}>{title}</Chip>
                        ))}
                        {player.sharedTitles.length > 3 ? (
                          <Chip>{`+${player.sharedTitles.length - 3}`}</Chip>
                        ) : null}
                      </span>
                      <span className="rank-bar">
                        <ProgressBar value={player.score * 100} label={t('players.similarity')} />
                      </span>
                      <span className="similar-score">
                        {formatPercent(player.score, i18n.language)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : webgl ? (
              <Suspense fallback={<GraphSkeleton />}>
                <SimilarityGraph
                  me={user?.nickname ?? ''}
                  players={players}
                  highlighted={highlighted}
                  selectedId={selectedId}
                  onHover={setHoveredId}
                  onSelect={setSelectedId}
                  low={low}
                  onDegrade={() => {
                    if (quality === 'auto') setDegraded(true);
                  }}
                />
              </Suspense>
            ) : (
              <p className="graph-fallback">{t('home.noWebgl')}</p>
            )}
            {view === 'graph' && cardPlayer ? (
              <PlayerCard
                player={cardPlayer}
                pinned={cardPlayer.id === selectedId}
                onClose={() => setSelectedId(null)}
              />
            ) : null}
          </div>
        </Card>
        {view === 'list' ? null : (
          <div className="home-side">
            <Card>
              <h2 className="block-title">{t('home.similarTitle')}</h2>
              <ol className="similar-list">
                {players.map((player) => (
                  <li key={player.id}>
                    <Link
                      className={
                        highlighted.has(player.id)
                          ? 'similar-item similar-item-active'
                          : 'similar-item'
                      }
                      to={`/players/${player.id}`}
                      onMouseEnter={() => setListId(player.id)}
                      onMouseLeave={() => setListId(null)}
                      onFocus={() => setListId(player.id)}
                      onBlur={() => setListId(null)}
                    >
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
        )}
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

export function HomePage() {
  const { status } = useAuth();
  return status === 'authenticated' ? <ForMe /> : <GuestHome />;
}
