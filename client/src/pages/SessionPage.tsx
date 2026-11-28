import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { describeError } from '@/api/describeError';
import { SessionDocument } from '@/api/sessions';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { useLoginLink } from '@/auth/useLoginLink';
import { Button, ButtonLink, Card, Chip, ErrorState, ProgressBar, Skeleton } from '@/components/ui';
import { GameCover } from '@/features/games/GameCover';
import { ReviewForm } from '@/features/reviews/ReviewForm';
import { ReviewList } from '@/features/reviews/ReviewList';
import { useSessionActions } from '@/features/sessions/useSessionActions';
import { formatDateTime, isPast } from '@/lib/format';

function SessionSkeleton() {
  return (
    <Card aria-hidden="true">
      <Skeleton height={160} />
      <Skeleton height={28} width="50%" />
      <Skeleton height={16} width="30%" />
    </Card>
  );
}

export function SessionPage() {
  const { t, i18n } = useTranslation();
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user, status } = useAuth();
  const loginLink = useLoginLink();
  const actions = useSessionActions();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const { data, loading, error, refetch } = useQuery(SessionDocument, { variables: { id } });
  const session = data?.session;

  let content;
  if (!session && loading) {
    content = <SessionSkeleton />;
  } else if (!session) {
    content = (
      <>
        <ErrorState
          message={error ? describeError(t, error) : t('errors.notFound')}
          onRetry={error ? () => void refetch() : undefined}
        />
        <ButtonLink to={routes.sessions} variant="secondary">
          {t('sessions.backToList')}
        </ButtonLink>
      </>
    );
  } else {
    const started = isPast(session.startsAt);
    const isOrganizer = session.organizer.id === user?.id;
    const busy = actions.busyId === session.id;
    const filled = (session.participantsCount / session.maxPlayers) * 100;
    const canJoin = !session.joined && !started && session.spotsLeft > 0;
    const sessionReviews = session.game.reviews.filter(
      (review) => review.session?.id === session.id,
    );
    const myReview = sessionReviews.find((review) => review.author.id === user?.id);

    content = (
      <div className="session-detail">
        <Card className="session-hero">
          <GameCover
            title={session.game.title}
            type={session.game.type}
            src={session.game.coverUrl}
          />
          <div className="session-hero-body">
            <h1>{session.title}</h1>
            <p className="game-meta">
              <Link className="pref-title" to={`/games/${session.game.id}`}>
                {session.game.title}
              </Link>
              <span>{formatDateTime(session.startsAt, i18n.language)}</span>
              <span>
                {t('sessions.organizer')}:{' '}
                <Link className="pref-title" to={`/players/${session.organizer.id}`}>
                  {session.organizer.nickname}
                </Link>
              </span>
            </p>
            <div className="session-tags">
              <Chip>
                {session.format === 'ONLINE'
                  ? t('sessions.formatOnline')
                  : `${t('sessions.formatOffline')}${session.city ? `, ${session.city}` : ''}`}
              </Chip>
              {session.game.platform ? <Chip>{session.game.platform}</Chip> : null}
              {session.game.genres.map((genre) => (
                <Chip key={genre.id}>{genre.name}</Chip>
              ))}
              {started ? <Chip>{t('sessions.started')}</Chip> : null}
            </div>
          </div>
        </Card>

        <div className="session-columns">
          <Card>
            <h2>
              {t('sessions.participantsTitle', {
                current: session.participantsCount,
                max: session.maxPlayers,
              })}
            </h2>
            <ProgressBar value={filled} label={t('sessions.fill')} />
            <ul className="participants">
              {session.participants.map((participant) => (
                <li key={participant.id}>
                  <Link className="participant" to={`/players/${participant.id}`}>
                    <span className="avatar" aria-hidden="true">
                      {participant.nickname.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="participant-name">{participant.nickname}</span>
                    {participant.city ? (
                      <span className="pref-type">{participant.city}</span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <h2>{t('sessions.actionsTitle')}</h2>
            {started ? <p className="profile-meta">{t('sessions.startedText')}</p> : null}
            <div className="profile-actions">
              {session.joined && !isOrganizer && !started ? (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void actions.leave(session.id)}
                >
                  {t('sessions.leave')}
                </Button>
              ) : null}
              {canJoin && status !== 'authenticated' ? (
                <>
                  <p className="profile-meta">{t('sessions.loginToJoin')}</p>
                  <ButtonLink {...loginLink}>{t('nav.login')}</ButtonLink>
                </>
              ) : null}
              {canJoin && status === 'authenticated' ? (
                <Button disabled={busy} onClick={() => void actions.join(session.id)}>
                  {t('sessions.join')}
                </Button>
              ) : null}
              {!session.joined && !started && session.spotsLeft === 0 ? (
                <p className="profile-meta">{t('sessions.full')}</p>
              ) : null}
              {session.joined && isOrganizer ? (
                <p className="profile-meta">{t('sessions.organizerNote')}</p>
              ) : null}
            </div>
            {isOrganizer ? (
              confirmCancel ? (
                <div className="profile-actions session-cancel" role="alert">
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      void actions.cancel(session.id).then((ok) => {
                        if (ok) {
                          void navigate(routes.sessions);
                        } else {
                          setConfirmCancel(false);
                        }
                      })
                    }
                  >
                    {t('sessions.cancelConfirm')}
                  </Button>
                  <Button variant="ghost" disabled={busy} onClick={() => setConfirmCancel(false)}>
                    {t('common.cancel')}
                  </Button>
                </div>
              ) : (
                <div className="profile-actions session-cancel">
                  <Button variant="ghost" onClick={() => setConfirmCancel(true)}>
                    {t('sessions.cancelSession')}
                  </Button>
                </div>
              )
            ) : null}
          </Card>
        </div>
        {started ? (
          <Card>
            <h2 className="block-title">{t('reviews.sessionTitle')}</h2>
            {session.joined && !myReview ? (
              <div className="review-own">
                <p className="profile-meta">
                  {t('reviews.howWasIt', { game: session.game.title })}
                </p>
                <ReviewForm gameId={session.game.id} sessionId={session.id} />
              </div>
            ) : null}
            <ReviewList
              reviews={sessionReviews}
              gameId={session.game.id}
              showSession={false}
              empty={t('reviews.sessionEmpty')}
            />
          </Card>
        ) : null}
      </div>
    );
  }

  return (
    <section className="page">
      <Link className="back-link" to={routes.sessions}>
        ← {t('sessions.backToList')}
      </Link>
      {content}
    </section>
  );
}
