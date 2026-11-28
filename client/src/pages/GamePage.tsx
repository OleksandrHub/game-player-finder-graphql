import { useQuery } from '@apollo/client/react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { describeError } from '@/api/describeError';
import { GameDocument } from '@/api/games';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { useLoginLink } from '@/auth/useLoginLink';
import {
  ButtonLink,
  Card,
  Chip,
  ErrorState,
  InterestScale,
  Skeleton,
  Stars,
} from '@/components/ui';
import { GameCover } from '@/features/games/GameCover';
import { usePreferences } from '@/features/games/usePreferences';
import { ReviewForm } from '@/features/reviews/ReviewForm';
import { ReviewList } from '@/features/reviews/ReviewList';
import { SessionCard } from '@/features/sessions/SessionCard';
import { useSessionActions } from '@/features/sessions/useSessionActions';
import { formatDateTime, formatNumber, isPast } from '@/lib/format';

export function GamePage() {
  const { t, i18n } = useTranslation();
  const { id = '' } = useParams();
  const { status, user } = useAuth();
  const loginLink = useLoginLink();
  const preferences = usePreferences();
  const actions = useSessionActions();
  const { data, loading, error, refetch } = useQuery(GameDocument, { variables: { id } });
  const game = data?.game;

  let content;
  if (!game && loading) {
    content = (
      <Card aria-hidden="true">
        <Skeleton height={200} />
        <Skeleton height={28} width="40%" />
      </Card>
    );
  } else if (!game) {
    content = (
      <ErrorState
        message={error ? describeError(t, error) : t('errors.notFound')}
        onRetry={error ? () => void refetch() : undefined}
      />
    );
  } else {
    const range =
      game.minPlayers === game.maxPlayers
        ? String(game.minPlayers)
        : `${game.minPlayers}–${game.maxPlayers}`;
    const myGameReview = game.reviews.find(
      (review) => review.author.id === user?.id && !review.session,
    );
    const allSessions = data.sessions.edges.map((edge) => edge.node);
    const sessions = allSessions.filter((session) => !isPast(session.startsAt)).slice(0, 4);
    const pastSessions = allSessions.filter((session) => isPast(session.startsAt)).reverse();
    const players = new Set(allSessions.flatMap((session) => session.participants.map((p) => p.id)))
      .size;

    content = (
      <div className="game-page">
        <Card className="game-hero">
          <div className="game-hero-cover">
            <GameCover title={game.title} type={game.type} src={game.coverUrl} />
          </div>
          <div className="game-hero-body">
            <h1>{game.title}</h1>
            <p className="game-meta">
              <span>{t(game.type === 'BOARD' ? 'games.typeBoard' : 'games.typeVideo')}</span>
              <span>{t('games.players', { range })}</span>
              {game.platform ? <span>{game.platform}</span> : null}
              {game.complexity != null ? (
                <span>
                  {t('games.complexity', { value: formatNumber(game.complexity, i18n.language) })}
                </span>
              ) : null}
            </p>
            <div className="session-tags">
              {game.genres.map((genre) => (
                <Chip key={genre.id}>{genre.name}</Chip>
              ))}
            </div>
            <dl className="game-stats">
              <div>
                <dt>{t('games.statUpcoming')}</dt>
                <dd>{allSessions.length - pastSessions.length}</dd>
              </div>
              <div>
                <dt>{t('games.statPast')}</dt>
                <dd>{pastSessions.length}</dd>
              </div>
              <div>
                <dt>{t('games.statPlayers')}</dt>
                <dd>{players}</dd>
              </div>
            </dl>
            <div className="game-rating">
              {game.averageRating != null ? (
                <>
                  <span className="game-rating-value">
                    {formatNumber(game.averageRating, i18n.language)}
                  </span>
                  <Stars
                    size="md"
                    value={game.averageRating}
                    label={t('reviews.ratingLabel', { value: game.averageRating })}
                  />
                  <span className="profile-meta">
                    {t('reviews.count', { count: game.reviews.length })}
                  </span>
                </>
              ) : (
                <span className="profile-meta">{t('games.noRating')}</span>
              )}
            </div>
            <div className="game-interest">
              <span className="game-interest-label">{t('games.interest')}</span>
              {status === 'authenticated' ? (
                <InterestScale
                  value={preferences.levelOf(game.id)}
                  onChange={(level) => void preferences.choose(game.id, level)}
                  label={t('games.interestFor', { title: game.title })}
                />
              ) : (
                <ButtonLink variant="secondary" className="btn-sm" {...loginLink}>
                  {t('games.loginToRate')}
                </ButtonLink>
              )}
            </div>
          </div>
        </Card>

        <div className="game-columns">
          <Card>
            <h2 className="block-title">
              {t('reviews.gameTitle', { count: game.reviews.length })}
            </h2>
            {status === 'authenticated' && !myGameReview ? (
              <details className="review-details">
                <summary className="btn btn-secondary btn-sm">{t('reviews.write')}</summary>
                <ReviewForm gameId={game.id} />
              </details>
            ) : null}
            <ReviewList reviews={game.reviews} gameId={game.id} empty={t('reviews.gameEmpty')} />
          </Card>
          <div className="player-sessions">
            <div className="page-head">
              <h2 className="block-title">{t('games.upcomingSessions')}</h2>
              <Link className="back-link" to={`${routes.sessions}?games=${game.id}`}>
                {t('guest.allSessions')} →
              </Link>
            </div>
            {sessions.length === 0 ? (
              <Card className="empty-state">
                <p>{t('games.noSessions')}</p>
                <ButtonLink to={routes.sessionNew} variant="secondary">
                  {t('sessions.create')}
                </ButtonLink>
              </Card>
            ) : (
              <div className="sessions-list">
                {sessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    busy={actions.busyId === session.id}
                    onJoin={() => void actions.join(session.id)}
                  />
                ))}
              </div>
            )}
            <h2 className="block-title game-past-title">
              {t('games.pastSessions', { count: pastSessions.length })}
            </h2>
            {pastSessions.length === 0 ? (
              <Card>
                <p className="profile-meta">{t('games.noPastSessions')}</p>
              </Card>
            ) : (
              <Card>
                <ul className="past-list">
                  {pastSessions.map((session) => {
                    const count = game.reviews.filter(
                      (review) => review.session?.id === session.id,
                    ).length;
                    return (
                      <li key={session.id}>
                        <Link className="past-item" to={`/sessions/${session.id}`}>
                          <span className="past-name">
                            {session.title}
                            <small>
                              {formatDateTime(session.startsAt, i18n.language)}
                              {session.city ? ` · ${session.city}` : ''}
                            </small>
                          </span>
                          <span className="past-meta">
                            {t('sessions.participants', {
                              current: session.participantsCount,
                              max: session.maxPlayers,
                            })}
                            {count > 0 ? ` · ${t('reviews.count', { count })}` : ''}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="page">
      <Link className="back-link" to={routes.games}>
        ← {t('players.back')}
      </Link>
      {content}
    </section>
  );
}
