import { useQuery } from '@apollo/client/react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { describeError } from '@/api/describeError';
import { MySessionsDocument } from '@/api/sessions';
import { routes } from '@/app/routes';
import { Button, ButtonLink, Card, ErrorState, Skeleton, Stars } from '@/components/ui';
import { ReviewForm } from '@/features/reviews/ReviewForm';
import { isPast } from '@/lib/format';
import { SessionCard } from './SessionCard';
import { SessionGroups } from './SessionGroups';
import { useSessionActions } from './useSessionActions';

type MySessionsProps = { mode: 'upcoming' | 'past' };

export function MySessions({ mode }: MySessionsProps) {
  const { t } = useTranslation();
  const actions = useSessionActions();
  const [openReview, setOpenReview] = useState<string | null>(null);
  const { data, loading, error, refetch } = useQuery(MySessionsDocument, {
    fetchPolicy: 'cache-and-network',
  });

  const sessions = useMemo(() => {
    const all = data?.me?.joinedSessions ?? [];
    return mode === 'upcoming'
      ? all.filter((session) => !isPast(session.startsAt))
      : all.filter((session) => isPast(session.startsAt)).reverse();
  }, [data, mode]);

  const reviewBySession = useMemo(
    () =>
      new Map(
        (data?.me?.reviews ?? []).flatMap((review) =>
          review.session ? [[review.session.id, review] as const] : [],
        ),
      ),
    [data],
  );

  if (!data && loading) {
    return (
      <div className="sessions-list" aria-hidden="true">
        {[0, 1, 2].map((key) => (
          <Card key={key} className="session-card">
            <Skeleton height={64} />
            <Skeleton height={20} width="60%" />
          </Card>
        ))}
      </div>
    );
  }
  if (!data) {
    return <ErrorState message={describeError(t, error)} onRetry={() => void refetch()} />;
  }
  if (sessions.length === 0) {
    return (
      <Card className="empty-state">
        <h2>{t(mode === 'upcoming' ? 'sessions.mineEmptyTitle' : 'sessions.pastEmptyTitle')}</h2>
        <p>{t(mode === 'upcoming' ? 'sessions.mineEmptyText' : 'sessions.pastEmptyText')}</p>
        <ButtonLink to={routes.sessions}>{t('sessions.browseAll')}</ButtonLink>
      </Card>
    );
  }

  return (
    <SessionGroups
      sessions={sessions}
      render={(session) => {
        const review = reviewBySession.get(session.id);
        const footer =
          mode === 'past' ? (
            review && openReview === session.id ? (
              <ReviewForm
                compact
                gameId={session.game.id}
                review={review}
                onDone={() => setOpenReview(null)}
              />
            ) : review ? (
              <div className="session-review-done">
                <span>{t('reviews.yours')}</span>
                <Stars
                  value={review.rating}
                  label={t('reviews.ratingLabel', { value: review.rating })}
                />
                {review.text ? <q>{review.text}</q> : null}
                <Button
                  variant="ghost"
                  className="btn-sm"
                  onClick={() => setOpenReview(session.id)}
                >
                  {t('reviews.edit')}
                </Button>
              </div>
            ) : openReview === session.id ? (
              <ReviewForm
                compact
                gameId={session.game.id}
                sessionId={session.id}
                onDone={() => setOpenReview(null)}
              />
            ) : (
              <div className="session-review-cta">
                <span>{t('reviews.howWasIt', { game: session.game.title })}</span>
                <Button
                  variant="secondary"
                  className="btn-sm"
                  onClick={() => setOpenReview(session.id)}
                >
                  {t('reviews.rate')}
                </Button>
              </div>
            )
          ) : null;
        return (
          <SessionCard
            key={session.id}
            session={session}
            busy={actions.busyId === session.id}
            onJoin={() => void actions.join(session.id)}
            footer={footer}
          />
        );
      }}
    />
  );
}
